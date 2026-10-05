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

  private let liveQueue = DispatchQueue(label: "com.vtmapp.edge.live", qos: .userInitiated)
  private let liveMaxDimension: CGFloat = 1280
  private let liveMinAreaFraction: CGFloat = 0.05
  private let liveBorderMargin: CGFloat = 0.015
  private let liveMinLineChars = 3
  private let liveMinTextLines = 3
  private let liveMinTextChars = 20
  private let liveLineLinkFactor: CGFloat = 2.0
  private let liveTextPadLines: CGFloat = 2.0
  private let liveTextCoverage: Double = 0.7

  private struct LiveTextLine {
    let rect: CGRect
    let weight: Int
    var center: CGPoint { CGPoint(x: rect.midX, y: rect.midY) }
  }

  @objc func detectQuad(_ imagePath: String,
                        viewAspect: Double,
                        resolve: @escaping RCTPromiseResolveBlock,
                        reject: @escaping RCTPromiseRejectBlock) {
    liveQueue.async {
      let path = imagePath.hasPrefix("file://") ? String(imagePath.dropFirst(7)) : imagePath
      guard let loaded = CIImage(contentsOf: URL(fileURLWithPath: path),
                                 options: [.applyOrientationProperty: true]) else {
        reject("EDGE_DETECT_FAILED", "Could not load image", nil)
        return
      }
      let visible = self.visibleRegion(of: loaded.extent, viewAspect: CGFloat(viewAspect))
      let scale = min(1, self.liveMaxDimension / max(visible.width, visible.height))
      let prepared = loaded
        .cropped(to: visible)
        .transformed(by: CGAffineTransform(translationX: -visible.minX, y: -visible.minY))
        .transformed(by: CGAffineTransform(scaleX: scale, y: scale))
      guard let cgImage = self.context.createCGImage(prepared, from: prepared.extent.integral) else {
        reject("EDGE_DETECT_FAILED", "Could not render image", nil)
        return
      }
      let width = CGFloat(cgImage.width)
      let height = CGFloat(cgImage.height)

      let edgeQuads = self.liveEdgeQuads(in: cgImage)
      let cluster = self.liveTextCluster(in: cgImage)

      var quad: [CGPoint]?
      var source = ""
      if let cluster = cluster {
        let totalWeight = cluster.reduce(0) { $0 + $1.weight }
        let containing = edgeQuads.filter { candidate in
          let covered = cluster
            .filter { self.polygon(candidate, contains: $0.center) }
            .reduce(0) { $0 + $1.weight }
          return Double(covered) >= Double(totalWeight) * self.liveTextCoverage
        }
        if let match = containing.min(by: { self.polygonArea($0) < self.polygonArea($1) }) {
          quad = match
          source = "edges+text"
        } else {
          quad = self.textClusterQuad(cluster, width: width, height: height)
          source = "text"
        }
      } else if let best = edgeQuads.max(by: {
        self.liveEdgeScore($0, width: width, height: height) < self.liveEdgeScore($1, width: width, height: height)
      }) {
        quad = best
        source = "edges"
      }

      var result: [String: Any] = ["width": Int(width), "height": Int(height)]
      guard let found = quad else {
        result["found"] = false
        resolve(result)
        return
      }
      let ordered = self.orderCorners(found)
      result["found"] = true
      result["corners"] = ordered.flatMap { [Double($0.x / width), Double($0.y / height)] }
      result["areaFraction"] = Double(self.polygonArea(ordered) / (width * height))
      result["source"] = source
      resolve(result)
    }
  }

  @objc func cropToQuad(_ imagePath: String,
                        corners: NSArray,
                        viewAspect: Double,
                        resolve: @escaping RCTPromiseResolveBlock,
                        reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.global(qos: .userInitiated).async {
      let values = corners.compactMap { ($0 as? NSNumber)?.doubleValue }
      guard values.count == 8 else {
        reject("EDGE_CROP_FAILED", "Expected 8 corner values", nil)
        return
      }
      let path = imagePath.hasPrefix("file://") ? String(imagePath.dropFirst(7)) : imagePath
      guard let ciImage = CIImage(contentsOf: URL(fileURLWithPath: path),
                                   options: [.applyOrientationProperty: true]) else {
        reject("EDGE_CROP_FAILED", "Could not load image", nil)
        return
      }
      let extent = ciImage.extent
      let visible = self.visibleRegion(of: extent, viewAspect: CGFloat(viewAspect))
      let offsetX = visible.minX - extent.minX
      let offsetY = (extent.height - visible.height) / 2
      let points = (0..<4).map { index -> CGPoint in
        let x = offsetX + CGFloat(values[index * 2]) * visible.width
        let y = offsetY + CGFloat(values[index * 2 + 1]) * visible.height
        return CGPoint(x: min(max(x, 0), extent.width - 1), y: min(max(y, 0), extent.height - 1))
      }
      let toImageSpace = { (point: CGPoint) -> CIVector in
        CIVector(x: extent.minX + point.x, y: extent.maxY - point.y)
      }

      guard let perspectiveFilter = CIFilter(name: "CIPerspectiveCorrection") else {
        reject("EDGE_CROP_FAILED", "Perspective filter unavailable", nil)
        return
      }
      perspectiveFilter.setValue(ciImage, forKey: kCIInputImageKey)
      perspectiveFilter.setValue(toImageSpace(points[0]), forKey: "inputTopLeft")
      perspectiveFilter.setValue(toImageSpace(points[1]), forKey: "inputTopRight")
      perspectiveFilter.setValue(toImageSpace(points[2]), forKey: "inputBottomRight")
      perspectiveFilter.setValue(toImageSpace(points[3]), forKey: "inputBottomLeft")

      guard let corrected = perspectiveFilter.outputImage,
            let croppedCGImage = self.context.createCGImage(corrected, from: corrected.extent),
            let croppedPath = self.writeJPEG(cgImage: croppedCGImage, prefix: "edge_live") else {
        reject("EDGE_CROP_FAILED", "Quad crop failed", nil)
        return
      }
      resolve(["path": croppedPath, "cropped": true])
    }
  }

  private func visibleRegion(of extent: CGRect, viewAspect: CGFloat) -> CGRect {
    guard viewAspect > 0, extent.height > 0 else { return extent }
    let photoAspect = extent.width / extent.height
    var visibleWidth = extent.width
    var visibleHeight = extent.height
    if viewAspect < photoAspect {
      visibleWidth = extent.height * viewAspect
    } else {
      visibleHeight = extent.width / viewAspect
    }
    return CGRect(x: extent.midX - visibleWidth / 2,
                  y: extent.midY - visibleHeight / 2,
                  width: visibleWidth,
                  height: visibleHeight)
  }

  private func liveEdgeQuads(in cgImage: CGImage) -> [[CGPoint]] {
    let request = VNDetectRectanglesRequest()
    request.minimumConfidence = 0.6
    request.minimumAspectRatio = 0.2
    request.maximumAspectRatio = 1.0
    request.quadratureTolerance = 30
    request.minimumSize = 0.2
    request.maximumObservations = 10

    let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
    try? handler.perform([request])

    let width = CGFloat(cgImage.width)
    let height = CGFloat(cgImage.height)
    let marginX = width * liveBorderMargin
    let marginY = height * liveBorderMargin
    let observations = (request.results as? [VNRectangleObservation]) ?? []
    return observations.compactMap { observation in
      let points = [observation.topLeft, observation.topRight, observation.bottomRight, observation.bottomLeft]
        .map { CGPoint(x: $0.x * width, y: (1 - $0.y) * height) }
      if polygonArea(points) < width * height * liveMinAreaFraction { return nil }
      let touchesBorder = points.contains {
        $0.x < marginX || $0.y < marginY || $0.x > width - marginX || $0.y > height - marginY
      }
      return touchesBorder ? nil : points
    }
  }

  private func liveTextCluster(in cgImage: CGImage) -> [LiveTextLine]? {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .fast
    request.usesLanguageCorrection = false

    let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
    do {
      try handler.perform([request])
    } catch {
      return nil
    }

    let width = CGFloat(cgImage.width)
    let height = CGFloat(cgImage.height)
    let observations = (request.results as? [VNRecognizedTextObservation]) ?? []
    let lines: [LiveTextLine] = observations.compactMap { observation in
      guard let text = observation.topCandidates(1).first?.string else { return nil }
      let weight = text.filter { $0.isLetter || $0.isNumber }.count
      if weight < liveMinLineChars { return nil }
      let box = observation.boundingBox
      return LiveTextLine(
        rect: CGRect(x: box.minX * width, y: (1 - box.maxY) * height,
                     width: box.width * width, height: box.height * height),
        weight: weight
      )
    }
    if lines.count < liveMinTextLines { return nil }

    var parent = Array(0..<lines.count)
    func root(_ index: Int) -> Int {
      var current = index
      while parent[current] != current {
        parent[current] = parent[parent[current]]
        current = parent[current]
      }
      return current
    }
    for i in 0..<lines.count {
      for j in (i + 1)..<lines.count {
        let a = lines[i].rect
        let b = lines[j].rect
        let gap = liveLineLinkFactor * max(a.height, b.height)
        if a.insetBy(dx: -gap, dy: -gap).intersects(b) {
          let rootI = root(i)
          let rootJ = root(j)
          parent[rootI] = rootJ
        }
      }
    }

    var groups: [Int: [LiveTextLine]] = [:]
    for index in 0..<lines.count {
      groups[root(index), default: []].append(lines[index])
    }
    let weightOf = { (group: [LiveTextLine]) -> Int in group.reduce(0) { $0 + $1.weight } }
    guard let best = groups.values.max(by: { weightOf($0) < weightOf($1) }) else { return nil }
    if best.count < liveMinTextLines || weightOf(best) < liveMinTextChars { return nil }
    return best
  }

  private func textClusterQuad(_ cluster: [LiveTextLine], width: CGFloat, height: CGFloat) -> [CGPoint] {
    let heights = cluster.map { $0.rect.height }.sorted()
    let pad = liveTextPadLines * heights[heights.count / 2]
    let left = min(max(cluster.map { $0.rect.minX }.min()! - pad, 0), width - 1)
    let top = min(max(cluster.map { $0.rect.minY }.min()! - pad, 0), height - 1)
    let right = min(max(cluster.map { $0.rect.maxX }.max()! + pad, 0), width - 1)
    let bottom = min(max(cluster.map { $0.rect.maxY }.max()! + pad, 0), height - 1)
    return [CGPoint(x: left, y: top), CGPoint(x: right, y: top),
            CGPoint(x: right, y: bottom), CGPoint(x: left, y: bottom)]
  }

  private func liveEdgeScore(_ quad: [CGPoint], width: CGFloat, height: CGFloat) -> CGFloat {
    let areaFraction = polygonArea(quad) / (width * height)
    let centerX = quad.reduce(0) { $0 + $1.x } / CGFloat(quad.count) / width
    let centerY = quad.reduce(0) { $0 + $1.y } / CGFloat(quad.count) / height
    let centerness = 1 - min(1, hypot(centerX - 0.5, centerY - 0.5) / 0.5)
    return areaFraction * (0.5 + 0.5 * centerness)
  }

  private func polygon(_ points: [CGPoint], contains point: CGPoint) -> Bool {
    let ordered = orderCorners(points)
    var inside = false
    var j = ordered.count - 1
    for i in 0..<ordered.count {
      let a = ordered[i]
      let b = ordered[j]
      if (a.y > point.y) != (b.y > point.y),
         point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x {
        inside.toggle()
      }
      j = i
    }
    return inside
  }

  private func polygonArea(_ points: [CGPoint]) -> CGFloat {
    var sum: CGFloat = 0
    for i in 0..<points.count {
      let p1 = points[i]
      let p2 = points[(i + 1) % points.count]
      sum += p1.x * p2.y - p2.x * p1.y
    }
    return abs(sum) / 2
  }

  private func orderCorners(_ points: [CGPoint]) -> [CGPoint] {
    let topLeft = points.min { ($0.x + $0.y) < ($1.x + $1.y) }!
    let bottomRight = points.max { ($0.x + $0.y) < ($1.x + $1.y) }!
    let topRight = points.max { ($0.x - $0.y) < ($1.x - $1.y) }!
    let bottomLeft = points.min { ($0.x - $0.y) < ($1.x - $1.y) }!
    return [topLeft, topRight, bottomRight, bottomLeft]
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
