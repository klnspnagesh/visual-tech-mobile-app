import Foundation
import CoreImage
import UIKit

// Mirrors android/app/src/main/python/dataplate_preprocess.py step for step:
// resolution cap -> grayscale -> glare/illumination flatten (blur-subtract) ->
// 1%-cutoff autocontrast -> median filter -> unsharp mask -> JPEG q95.
// Resolves a JSON *string* (not a dictionary) since that's what the Android
// side returns and the JS caller already does JSON.parse() on the result.
@objc(ImagePreprocessor)
class ImagePreprocessor: NSObject {

  @objc static func requiresMainQueueSetup() -> Bool { return false }

  private let context = CIContext()

  // CIColorKernel (not general CIKernel) can only read each input's current
  // pixel (__sample), which is exactly what a per-pixel subtract needs and
  // keeps this compiled once instead of per call.
  private static let flattenKernel: CIColorKernel? = {
    let source = """
    kernel vec4 flattenGlare(__sample image, __sample background) {
        vec3 diff = image.rgb - background.rgb + vec3(1.0);
        return vec4(clamp(diff, 0.0, 1.0), image.a);
    }
    """
    return CIColorKernel(source: source)
  }()

  @objc func preprocessImage(_ base64Image: String,
                              resolve: @escaping RCTPromiseResolveBlock,
                              reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.global(qos: .userInitiated).async {
      guard let data = Data(base64Encoded: base64Image),
            var ciImage = CIImage(data: data, options: [.applyOrientationProperty: true]) else {
        resolve(self.jsonResult(success: false, error: "Could not decode image"))
        return
      }

      let maxDim: CGFloat = 3000
      let extent = ciImage.extent
      let longestSide = max(extent.width, extent.height)
      if longestSide > maxDim {
        let scale = maxDim / longestSide
        ciImage = ciImage.transformed(by: CGAffineTransform(scaleX: scale, y: scale))
      }

      let workingExtent = ciImage.extent.integral
      guard workingExtent.width > 0, workingExtent.height > 0 else {
        resolve(self.jsonResult(success: false, error: "Invalid image dimensions"))
        return
      }

      guard let grayFilter = CIFilter(name: "CIColorMatrix") else {
        resolve(self.jsonResult(success: false, error: "CIColorMatrix unavailable"))
        return
      }
      // ITU-R 601-2 luma weights — matches PIL's convert('L') exactly, rather
      // than CIColorControls' desaturation (different weighting).
      let lumaVector = CIVector(x: 0.299, y: 0.587, z: 0.114, w: 0)
      grayFilter.setValue(ciImage, forKey: kCIInputImageKey)
      grayFilter.setValue(lumaVector, forKey: "inputRVector")
      grayFilter.setValue(lumaVector, forKey: "inputGVector")
      grayFilter.setValue(lumaVector, forKey: "inputBVector")
      grayFilter.setValue(CIVector(x: 0, y: 0, z: 0, w: 1), forKey: "inputAVector")
      guard var working = grayFilter.outputImage?.cropped(to: workingExtent) else {
        resolve(self.jsonResult(success: false, error: "Grayscale step failed"))
        return
      }

      let radius = max(15.0, Double(min(workingExtent.width, workingExtent.height)) / 40.0)
      guard let blurFilter = CIFilter(name: "CIGaussianBlur") else {
        resolve(self.jsonResult(success: false, error: "CIGaussianBlur unavailable"))
        return
      }
      blurFilter.setValue(working, forKey: kCIInputImageKey)
      blurFilter.setValue(radius, forKey: kCIInputRadiusKey)
      guard let background = blurFilter.outputImage?.cropped(to: workingExtent),
            let flattenKernel = ImagePreprocessor.flattenKernel else {
        resolve(self.jsonResult(success: false, error: "Blur step failed"))
        return
      }
      working = flattenKernel.apply(extent: workingExtent, arguments: [working, background]) ?? working

      working = self.autocontrast(working, extent: workingExtent, cutoff: 0.01) ?? working

      if let medianFilter = CIFilter(name: "CIMedianFilter") {
        medianFilter.setValue(working, forKey: kCIInputImageKey)
        working = medianFilter.outputImage?.cropped(to: workingExtent) ?? working
      }

      if let sharpenFilter = CIFilter(name: "CIUnsharpMask") {
        sharpenFilter.setValue(working, forKey: kCIInputImageKey)
        sharpenFilter.setValue(1.5, forKey: kCIInputRadiusKey)
        // CIUnsharpMask has no direct equivalent of PIL's percent/threshold
        // params — intensity tuned to visually approximate percent=150; may
        // need adjustment once compared side-by-side against Android output.
        sharpenFilter.setValue(1.5, forKey: kCIInputIntensityKey)
        working = sharpenFilter.outputImage?.cropped(to: workingExtent) ?? working
      }

      guard let cgImage = self.context.createCGImage(working, from: workingExtent) else {
        resolve(self.jsonResult(success: false, error: "Failed to render preprocessed image"))
        return
      }
      guard let jpegData = UIImage(cgImage: cgImage).jpegData(compressionQuality: 0.95) else {
        resolve(self.jsonResult(success: false, error: "Failed to encode JPEG"))
        return
      }
      resolve(self.jsonResult(success: true, data: jpegData.base64EncodedString()))
    }
  }

  // Replicates PIL's ImageOps.autocontrast(cutoff=1): clip 1% of pixels at
  // each histogram end, then linearly stretch the remaining range to [0,1].
  private func autocontrast(_ image: CIImage, extent: CGRect, cutoff: Double) -> CIImage? {
    guard let histogramFilter = CIFilter(name: "CIAreaHistogram") else { return nil }
    histogramFilter.setValue(image, forKey: kCIInputImageKey)
    histogramFilter.setValue(CIVector(cgRect: extent), forKey: "inputExtent")
    histogramFilter.setValue(256, forKey: "inputCount")
    histogramFilter.setValue(1.0, forKey: kCIInputScaleKey)
    guard let histogramImage = histogramFilter.outputImage else { return nil }

    let bins = 256
    var histogramData = [Float](repeating: 0, count: bins * 4)
    context.render(histogramImage,
                    toBitmap: &histogramData,
                    rowBytes: bins * MemoryLayout<Float>.size * 4,
                    bounds: CGRect(x: 0, y: 0, width: bins, height: 1),
                    format: .RGBAf,
                    colorSpace: nil)

    var counts = [Double](repeating: 0, count: bins)
    var total = 0.0
    for i in 0..<bins {
      // R channel only — image is grayscale, so R == G == B per pixel.
      counts[i] = Double(histogramData[i * 4])
      total += counts[i]
    }
    guard total > 0 else { return image }

    var cumulative = 0.0
    var low = 0
    for i in 0..<bins {
      cumulative += counts[i]
      if cumulative / total >= cutoff { low = i; break }
    }
    cumulative = 0.0
    var high = bins - 1
    for i in stride(from: bins - 1, through: 0, by: -1) {
      cumulative += counts[i]
      if cumulative / total >= cutoff { high = i; break }
    }
    guard high > low else { return image }

    let lowFrac = Double(low) / Double(bins - 1)
    let highFrac = Double(high) / Double(bins - 1)
    let scale = 1.0 / (highFrac - lowFrac)
    let bias = -lowFrac * scale

    guard let matrixFilter = CIFilter(name: "CIColorMatrix") else { return image }
    matrixFilter.setValue(image, forKey: kCIInputImageKey)
    matrixFilter.setValue(CIVector(x: scale, y: 0, z: 0, w: 0), forKey: "inputRVector")
    matrixFilter.setValue(CIVector(x: 0, y: scale, z: 0, w: 0), forKey: "inputGVector")
    matrixFilter.setValue(CIVector(x: 0, y: 0, z: scale, w: 0), forKey: "inputBVector")
    matrixFilter.setValue(CIVector(x: 0, y: 0, z: 0, w: 1), forKey: "inputAVector")
    matrixFilter.setValue(CIVector(x: bias, y: bias, z: bias, w: 0), forKey: "inputBiasVector")
    guard let stretched = matrixFilter.outputImage else { return image }

    guard let clampFilter = CIFilter(name: "CIColorClamp") else { return stretched.cropped(to: extent) }
    clampFilter.setValue(stretched, forKey: kCIInputImageKey)
    clampFilter.setValue(CIVector(x: 0, y: 0, z: 0, w: 0), forKey: "inputMinComponents")
    clampFilter.setValue(CIVector(x: 1, y: 1, z: 1, w: 1), forKey: "inputMaxComponents")
    return (clampFilter.outputImage ?? stretched).cropped(to: extent)
  }

  private func jsonResult(success: Bool, data: String? = nil, error: String? = nil) -> String {
    var dict: [String: Any] = ["success": success]
    if let data = data { dict["data"] = data }
    if let error = error { dict["error"] = error }
    guard let jsonData = try? JSONSerialization.data(withJSONObject: dict),
          let jsonString = String(data: jsonData, encoding: .utf8) else {
      return "{\"success\":false,\"error\":\"Failed to encode result\"}"
    }
    return jsonString
  }
}
