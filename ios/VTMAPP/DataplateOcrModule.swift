import Foundation
import Vision
import CoreImage
import UIKit

// Mirrors android/app/src/main/java/com/vtmapp/DataplateOcrModule.kt: a first
// whole-image OCR pass, then a second pass that re-OCRs each detected text
// row individually (cropped + zoomed) for better accuracy on embossed plates.
@objc(DataplateOcr)
class DataplateOcr: NSObject {

  @objc static func requiresMainQueueSetup() -> Bool { return false }

  private let ciContext = CIContext()
  private let rowZoomScale: CGFloat = 3.0

  @objc func recognizeText(_ imagePath: String,
                            resolve: @escaping RCTPromiseResolveBlock,
                            reject: @escaping RCTPromiseRejectBlock) {
    recognize(imagePath, degrees: 0, resolve: resolve, reject: reject)
  }

  @objc func recognizeTextRotated(_ imagePath: String,
                                   degrees: Int,
                                   resolve: @escaping RCTPromiseResolveBlock,
                                   reject: @escaping RCTPromiseRejectBlock) {
    recognize(imagePath, degrees: degrees, resolve: resolve, reject: reject)
  }

  private func recognize(_ imagePath: String,
                         degrees: Int,
                         resolve: @escaping RCTPromiseResolveBlock,
                         reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.global(qos: .userInitiated).async {
      let path = imagePath.hasPrefix("file://") ? String(imagePath.dropFirst(7)) : imagePath
      guard let cgImage = self.loadOrientedCGImage(path: path, degrees: degrees) else {
        resolve(["text": ""])
        return
      }
      do {
        let lines = try self.recognizeLines(in: cgImage)
        if lines.isEmpty {
          resolve(["text": ""])
          return
        }
        let rows = self.groupIntoRows(lines: lines)
        let rowTexts = self.refineRows(rows, in: cgImage)
        resolve(["text": rowTexts.joined(separator: "\n")])
      } catch {
        reject("OCR_FAILED", error.localizedDescription, error)
      }
    }
  }

  // Baking EXIF orientation into the pixels up front (rather than passing an
  // orientation to Vision) keeps all downstream row/crop geometry in one
  // consistent, already-upright pixel space — same approach as the Android
  // EXIF-matrix rotation.
  private func loadOrientedCGImage(path: String, degrees: Int = 0) -> CGImage? {
    guard let loaded = CIImage(contentsOf: URL(fileURLWithPath: path),
                               options: [.applyOrientationProperty: true]) else {
      return nil
    }
    let ciImage: CIImage
    switch ((degrees % 360) + 360) % 360 {
    case 90:
      ciImage = loaded.oriented(.right)
    case 180:
      ciImage = loaded.oriented(.down)
    case 270:
      ciImage = loaded.oriented(.left)
    default:
      ciImage = loaded
    }
    return ciContext.createCGImage(ciImage, from: ciImage.extent)
  }

  private struct LineBox {
    let text: String
    let rect: CGRect // pixel space, top-left origin
  }

  private func recognizeLines(in cgImage: CGImage) throws -> [LineBox] {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    // Off, to match ML Kit: language "correction" would rewrite serial/model
    // codes (e.g. "SDR-400") into dictionary words.
    request.usesLanguageCorrection = false

    let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
    try handler.perform([request])

    let width = CGFloat(cgImage.width)
    let height = CGFloat(cgImage.height)
    return (request.results ?? []).compactMap { obs in
      guard let candidate = obs.topCandidates(1).first else { return nil }
      let bb = obs.boundingBox // normalized 0-1, origin bottom-left
      let rect = CGRect(
        x: bb.minX * width,
        y: (1 - bb.maxY) * height,
        width: bb.width * width,
        height: bb.height * height
      )
      return LineBox(text: candidate.string, rect: rect)
    }
  }

  // Groups lines into rows by vertical-center overlap (against each row's
  // first line), then sorts each row left-to-right — reconstructs correct
  // reading order for multi-column dataplates that Vision/ML Kit's default
  // ordering can get wrong.
  private func groupIntoRows(lines: [LineBox]) -> [[LineBox]] {
    let sorted = lines.sorted { $0.rect.minY < $1.rect.minY }
    var rows: [[LineBox]] = []
    for line in sorted {
      if let ref = rows.last?.first {
        let threshold = max(line.rect.height, ref.rect.height) / 2
        if abs(line.rect.midY - ref.rect.midY) <= threshold {
          rows[rows.count - 1].append(line)
          continue
        }
      }
      rows.append([line])
    }
    return rows.map { row in row.sorted { $0.rect.minX < $1.rect.minX } }
  }

  private func refineRows(_ rows: [[LineBox]], in cgImage: CGImage) -> [String] {
    let imageWidth = CGFloat(cgImage.width)
    let imageHeight = CGFloat(cgImage.height)
    let unions: [CGRect] = rows.map { row in
      row.dropFirst().reduce(row[0].rect) { $0.union($1.rect) }
    }

    var results = [String](repeating: "", count: rows.count)
    let queue = DispatchQueue(label: "com.vtmapp.dataplateocr.rowqueue", attributes: .concurrent)
    let group = DispatchGroup()
    let lock = NSLock()

    for i in 0..<rows.count {
      group.enter()
      queue.async {
        defer { group.leave() }
        let union = unions[i]
        let prevBottom = i > 0 ? unions[i - 1].maxY : 0
        let nextTop = i < rows.count - 1 ? unions[i + 1].minY : imageHeight

        // Padding clamped so neighboring row crops never overlap, same as Android.
        let desiredPadY = max(4, union.height * 0.5)
        let padYAbove = min(desiredPadY, max(0, (union.minY - prevBottom) / 2))
        let padYBelow = min(desiredPadY, max(0, (nextTop - union.maxY) / 2))
        let padX = max(4, union.width * 0.08)

        var cropRect = CGRect(
          x: union.minX - padX,
          y: union.minY - padYAbove,
          width: union.width + padX * 2,
          height: union.height + padYAbove + padYBelow
        )
        cropRect = cropRect.intersection(CGRect(x: 0, y: 0, width: imageWidth, height: imageHeight))

        let joinedFallback = rows[i].map { $0.text }.joined(separator: " ")

        guard cropRect.width > 0, cropRect.height > 0,
              let cropped = cgImage.cropping(to: cropRect) else {
          lock.lock(); results[i] = joinedFallback; lock.unlock()
          return
        }

        let scaledWidth = Int(CGFloat(cropped.width) * self.rowZoomScale)
        let scaledHeight = Int(CGFloat(cropped.height) * self.rowZoomScale)
        guard let scaled = self.scale(cgImage: cropped, toWidth: scaledWidth, height: scaledHeight) else {
          lock.lock(); results[i] = joinedFallback; lock.unlock()
          return
        }

        var zoomedText = ""
        if let lines = try? self.recognizeLines(in: scaled), !lines.isEmpty {
          zoomedText = lines.sorted { $0.rect.minX < $1.rect.minX }
            .map { $0.text }.joined(separator: " ")
            .trimmingCharacters(in: .whitespaces)
        }

        lock.lock()
        results[i] = zoomedText.isEmpty ? joinedFallback : zoomedText
        lock.unlock()
      }
    }
    group.wait()
    return results
  }

  private func scale(cgImage: CGImage, toWidth width: Int, height: Int) -> CGImage? {
    guard width > 0, height > 0,
          let colorSpace = cgImage.colorSpace,
          let context = CGContext(
            data: nil, width: width, height: height,
            bitsPerComponent: cgImage.bitsPerComponent,
            bytesPerRow: 0, space: colorSpace,
            bitmapInfo: cgImage.bitmapInfo.rawValue
          ) else { return nil }
    context.interpolationQuality = .high
    context.draw(cgImage, in: CGRect(x: 0, y: 0, width: width, height: height))
    return context.makeImage()
  }
}
