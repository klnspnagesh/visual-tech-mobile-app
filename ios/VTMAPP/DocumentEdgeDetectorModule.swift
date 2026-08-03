import Foundation
import Vision
import CoreImage
import UIKit

// Mirrors android/app/src/main/java/com/vtmapp/DocumentEdgeDetectorModule.kt,
// swapping OpenCV's Canny+contour+hull pipeline for Vision's rectangle
// detector and OpenCV's warpPerspective for Core Image's CIPerspectiveCorrection.
@objc(DocumentEdgeDetector)
class DocumentEdgeDetector: NSObject {

  @objc static func requiresMainQueueSetup() -> Bool { return false }

  private let context = CIContext()

  @objc func detectAndCrop(_ imagePath: String,
                            resolve: @escaping RCTPromiseResolveBlock,
                            reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.global(qos: .userInitiated).async {
      let path = imagePath.hasPrefix("file://") ? String(imagePath.dropFirst(7)) : imagePath
      guard let ciImage = CIImage(contentsOf: URL(fileURLWithPath: path),
                                   options: [.applyOrientationProperty: true]) else {
        reject("EDGE_DETECT_FAILED", "Could not load image", nil)
        return
      }
      let extent = ciImage.extent
      guard let cgImage = self.context.createCGImage(ciImage, from: extent) else {
        reject("EDGE_DETECT_FAILED", "Could not render image", nil)
        return
      }

      let request = VNDetectRectanglesRequest()
      request.minimumConfidence = 0.6
      request.minimumAspectRatio = 0.2
      request.maximumAspectRatio = 1.0
      request.quadratureTolerance = 30
      // Approximates Android's MIN_AREA_FRACTION = 0.15 (fraction of frame area).
      request.minimumSize = 0.387
      request.maximumObservations = 10

      let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
      try? handler.perform([request])

      guard let observations = request.results as? [VNRectangleObservation],
            !observations.isEmpty else {
        self.resolveUncropped(ciImage: ciImage, resolve: resolve, reject: reject)
        return
      }

      // Largest quad wins — mirrors Android's "track the largest accepted quad".
      let best = observations.max { self.area(of: $0) < self.area(of: $1) }!

      let width = extent.width
      let height = extent.height
      // VNRectangleObservation corners are normalized with a bottom-left
      // origin, same convention CIImage/CIPerspectiveCorrection use — no
      // axis flip needed, just scale by the image's pixel dimensions.
      let topLeft = CGPoint(x: best.topLeft.x * width, y: best.topLeft.y * height)
      let topRight = CGPoint(x: best.topRight.x * width, y: best.topRight.y * height)
      let bottomLeft = CGPoint(x: best.bottomLeft.x * width, y: best.bottomLeft.y * height)
      let bottomRight = CGPoint(x: best.bottomRight.x * width, y: best.bottomRight.y * height)

      guard let perspectiveFilter = CIFilter(name: "CIPerspectiveCorrection") else {
        self.resolveUncropped(ciImage: ciImage, resolve: resolve, reject: reject)
        return
      }
      perspectiveFilter.setValue(ciImage, forKey: kCIInputImageKey)
      perspectiveFilter.setValue(CIVector(cgPoint: topLeft), forKey: "inputTopLeft")
      perspectiveFilter.setValue(CIVector(cgPoint: topRight), forKey: "inputTopRight")
      perspectiveFilter.setValue(CIVector(cgPoint: bottomLeft), forKey: "inputBottomLeft")
      perspectiveFilter.setValue(CIVector(cgPoint: bottomRight), forKey: "inputBottomRight")

      guard let corrected = perspectiveFilter.outputImage,
            let croppedCGImage = self.context.createCGImage(corrected, from: corrected.extent) else {
        self.resolveUncropped(ciImage: ciImage, resolve: resolve, reject: reject)
        return
      }

      guard let croppedPath = self.writeJPEG(cgImage: croppedCGImage, prefix: "edge_crop") else {
        reject("EDGE_DETECT_FAILED", "Could not write cropped image", nil)
        return
      }
      resolve(["path": croppedPath, "cropped": true])
    }
  }

  private func area(of observation: VNRectangleObservation) -> CGFloat {
    let points = [observation.topLeft, observation.topRight, observation.bottomRight, observation.bottomLeft]
    var sum: CGFloat = 0
    for i in 0..<points.count {
      let p1 = points[i]
      let p2 = points[(i + 1) % points.count]
      sum += p1.x * p2.y - p2.x * p1.y
    }
    return abs(sum) / 2
  }

  private func resolveUncropped(ciImage: CIImage,
                                 resolve: @escaping RCTPromiseResolveBlock,
                                 reject: @escaping RCTPromiseRejectBlock) {
    guard let cgImage = self.context.createCGImage(ciImage, from: ciImage.extent),
          let path = self.writeJPEG(cgImage: cgImage, prefix: "edge_oriented") else {
      reject("EDGE_DETECT_FAILED", "Could not write fallback image", nil)
      return
    }
    resolve(["path": path, "cropped": false])
  }

  private func writeJPEG(cgImage: CGImage, prefix: String) -> String? {
    let uiImage = UIImage(cgImage: cgImage)
    guard let data = uiImage.jpegData(compressionQuality: 0.95) else { return nil }
    let filename = "\(prefix)_\(Int(Date().timeIntervalSince1970 * 1000)).jpg"
    let cachesURL = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
    let fileURL = cachesURL.appendingPathComponent(filename)
    do {
      try data.write(to: fileURL)
      return "file://" + fileURL.path
    } catch {
      return nil
    }
  }
}
