import Foundation
import PDFKit
import UIKit

@objc(PdfThumbnail)
class PdfThumbnail: NSObject {

  @objc static func requiresMainQueueSetup() -> Bool { return false }

  @objc func generate(_ pdfPath: String,
                      outputPath: String,
                      maxSize: Double,
                      resolve: @escaping RCTPromiseResolveBlock,
                      reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.global(qos: .userInitiated).async {
      let outputURL = PdfThumbnail.fileURL(outputPath)
      guard let document = PDFDocument(url: PdfThumbnail.fileURL(pdfPath)),
            let page = document.page(at: 0) else {
        reject("PDF_THUMBNAIL_FAILED", "Could not open PDF", nil)
        return
      }

      let bounds = page.bounds(for: .mediaBox)
      let isQuarterTurn = page.rotation % 180 != 0
      let pageWidth = isQuarterTurn ? bounds.height : bounds.width
      let pageHeight = isQuarterTurn ? bounds.width : bounds.height
      let longest = max(pageWidth, pageHeight)
      guard longest > 0 else {
        reject("PDF_THUMBNAIL_FAILED", "PDF page has no size", nil)
        return
      }

      let scale = CGFloat(max(maxSize, 1)) / longest
      let size = CGSize(width: max(1, pageWidth * scale), height: max(1, pageHeight * scale))
      guard let data = page.thumbnail(of: size, for: .mediaBox).jpegData(compressionQuality: 0.8) else {
        reject("PDF_THUMBNAIL_FAILED", "Could not encode thumbnail", nil)
        return
      }

      do {
        try FileManager.default.createDirectory(at: outputURL.deletingLastPathComponent(),
                                                withIntermediateDirectories: true)
        try data.write(to: outputURL, options: .atomic)
        resolve(outputURL.path)
      } catch {
        reject("PDF_THUMBNAIL_FAILED", error.localizedDescription, error)
      }
    }
  }

  private static func fileURL(_ path: String) -> URL {
    if path.hasPrefix("file://"), let url = URL(string: path) {
      return url
    }
    return URL(fileURLWithPath: path)
  }
}
