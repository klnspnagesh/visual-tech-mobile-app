import UIKit
import ImageIO

// MARK: - UIColor hex helper
private extension UIColor {
    convenience init(hex: String) {
        var h = hex.trimmingCharacters(in: .whitespacesAndNewlines).replacingOccurrences(of: "#", with: "")
        var rgb: UInt64 = 0
        Scanner(string: h).scanHexInt64(&rgb)
        self.init(
            red:   CGFloat((rgb & 0xFF0000) >> 16) / 255,
            green: CGFloat((rgb & 0x00FF00) >>  8) / 255,
            blue:  CGFloat( rgb & 0x0000FF       ) / 255,
            alpha: 1
        )
    }
}

// MARK: - Photo Editor View Controller
class PhotoEditorViewController: UIViewController {

    // MARK: - Palette
    private let C_BG_DARK       = UIColor(hex: "#000000")
    private let C_TOOLBAR       = UIColor(hex: "#1C1C1E")
    private let C_BTN           = UIColor(hex: "#3A3A3C")
    private let C_BTN_ACTIVE    = UIColor(hex: "#0A84FF")
    private let C_BTN_GREEN     = UIColor(hex: "#30D158")
    private let C_ICON_INACTIVE = UIColor(hex: "#8E8E93")
    private let C_DIVIDER       = UIColor(hex: "#3A3A3C")

    // MARK: - Mode constants
    private let MODE_NONE   = -1
    private let MODE_MARK   = 0
    private let MODE_CROP   = 1
    private let MODE_FLIP   = 2
    private let MODE_ROTATE = 3

    // MARK: - Callbacks
    var onSave:   (([String: Any]) -> Void)?
    var onCancel: (() -> Void)?

    // MARK: - Image state
    private let imagePath: String
    private var displayImage: UIImage?

    // MARK: - Edit mode
    private var editMode: Int = -1   // MODE_NONE

    // MARK: - Stroke state
    private var strokes:      [UIBezierPath] = []
    private var strokeColors: [UIColor]      = []
    private var strokeWidths: [CGFloat]      = []
    private struct StrokeState {
        var paths: [UIBezierPath]; var colors: [UIColor]; var widths: [CGFloat]
    }
    private var undoStack: [StrokeState] = []

    // MARK: - Crop state
    private var cropRect            = CGRect.zero
    private var cropAspectRatio: CGFloat = 0        // 0 = free
    private var isCropPreviewActive = false
    private var previewImage: UIImage?
    private var preCropImage: UIImage?              // image under the preview, for re-adjusting
    private var savedCropRect        = CGRect.zero
    private var savedCropAspectRatio: CGFloat = 0
    private var cropWasCommitted    = false
    private var committedCropSize   = CGSize.zero

    // MARK: - Brush state (mutable for sliders)
    private var brushColor: UIColor = .red
    private var brushWidth: CGFloat = 10

    // MARK: - Canvas constraint refs (for crop horizontal margin)
    private var canvasLeadingConstraint: NSLayoutConstraint!
    private var canvasTrailingConstraint: NSLayoutConstraint!

    // MARK: - Slider refs
    private var colorSliderRef: UIView?
    private var brushSizeSliderRef: BrushSizeSliderView?

    // MARK: - UI refs
    private var drawingView:  DrawingView!
    private var saveButton:   UIButton!
    private var saveLabel:    UILabel!
    private var spinner:      UIActivityIndicatorView!
    private var closeButton:  UIButton!
    private var isSaving      = false

    private var markPanelView:   UIView!
    private var cropPanelView:   UIView!
    private var flipPanelView:   UIView!
    private var rotatePanelView: UIView!

    // Toolbar
    private var toolButtons:    [UIButton] = []
    private var toolIconLabels: [UILabel]  = []
    private var toolTextLabels: [UILabel]  = []
    private var toolDots:       [UIView]   = []
    private var activeToolIndex: Int?      = nil

    // Crop
    private var aspectRatioButtons: [String: UIButton] = [:]
    private var cropButtonIndex: Int?

    // MARK: - Init
    init(imagePath: String) {
        self.imagePath = imagePath
        super.init(nibName: nil, bundle: nil)
    }
    required init?(coder: NSCoder) { fatalError() }

    override var prefersStatusBarHidden: Bool { return true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { return .portrait }

    // MARK: - Lifecycle
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = C_BG_DARK
        if displayImage == nil { loadImage() }
        buildUI()
    }

    // MARK: - Load & fix orientation
    func prepareImage() -> Bool {
        if displayImage == nil { loadImage() }
        return displayImage != nil
    }

    private static let maxEditPixels: Double = 16_000_000

    private func loadImage() {
        var path = imagePath
        if path.hasPrefix("file://") { path = String(path.dropFirst(7)) }
        guard let raw = downsampledImage(atPath: path) ?? UIImage(contentsOfFile: path) else { return }
        displayImage = normalized(raw)
    }

    private func downsampledImage(atPath path: String) -> UIImage? {
        let sourceOptions = [kCGImageSourceShouldCache: false] as CFDictionary
        guard let source = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, sourceOptions),
              let props = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
              let width = (props[kCGImagePropertyPixelWidth] as? NSNumber)?.doubleValue,
              let height = (props[kCGImagePropertyPixelHeight] as? NSNumber)?.doubleValue,
              width > 0, height > 0 else { return nil }
        let scale = min(1, (PhotoEditorViewController.maxEditPixels / (width * height)).squareRoot())
        let maxSide = max(1, Int((max(width, height) * scale).rounded(.down)))
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceShouldCacheImmediately: true,
            kCGImageSourceThumbnailMaxPixelSize: maxSide,
        ]
        guard let cgImage = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else { return nil }
        return UIImage(cgImage: cgImage, scale: 1, orientation: .up)
    }

    private func normalized(_ image: UIImage) -> UIImage {
        guard image.imageOrientation != .up else { return image }
        let fmt = UIGraphicsImageRendererFormat()
        fmt.scale = 1
        return UIGraphicsImageRenderer(size: image.size, format: fmt).image { _ in
            image.draw(in: CGRect(origin: .zero, size: image.size))
        }
    }

    // MARK: - Build UI
    private func buildUI() {
        let header      = buildHeader()
        let canvas      = buildCanvas()
        let markPanel   = buildMarkPanel()
        let cropPanel   = buildCropPanel()
        let flipPanel   = buildFlipPanel()
        let rotatePanel = buildRotatePanel()
        let divider     = makeDivider()
        let toolbar     = buildToolbar()

        markPanelView   = markPanel
        cropPanelView   = cropPanel
        flipPanelView   = flipPanel
        rotatePanelView = rotatePanel

        markPanel.isHidden   = true
        cropPanel.isHidden   = true
        flipPanel.isHidden   = true
        rotatePanel.isHidden = true

        let rootStack = UIStackView(arrangedSubviews: [
            header, canvas,
            markPanel, cropPanel, flipPanel, rotatePanel,
            divider, toolbar
        ])
        rootStack.axis = .vertical
        rootStack.alignment = .fill
        rootStack.distribution = .fill
        rootStack.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(rootStack)

        NSLayoutConstraint.activate([
            rootStack.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            rootStack.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            rootStack.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            rootStack.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),

            header.heightAnchor.constraint(equalToConstant: 56),
            divider.heightAnchor.constraint(equalToConstant: 1),
            toolbar.heightAnchor.constraint(equalToConstant: 64),
        ])

        canvas.setContentHuggingPriority(.defaultLow, for: .vertical)
        canvas.setContentCompressionResistancePriority(.defaultLow, for: .vertical)
    }

    // MARK: - Header
    private func buildHeader() -> UIView {
        let header = UIView()
        header.backgroundColor = C_TOOLBAR

        // Close button
        let close = roundedButton(color: C_BTN, radius: 22)
        close.setTitle("✕", for: .normal)
        close.setTitleColor(.white, for: .normal)
        close.titleLabel?.font = .systemFont(ofSize: 15)
        close.addTarget(self, action: #selector(closeTapped), for: .touchUpInside)
        close.accessibilityIdentifier = "photo_editor_close"
        closeButton = close

        // Title
        let title = UILabel()
        title.text = "Edit Photo"
        title.textColor = .white
        title.font = .boldSystemFont(ofSize: 16)
        title.textAlignment = .center

        // Save button (contains label + spinner in FrameLayout equivalent)
        let saveWrapper = UIView()
        saveWrapper.backgroundColor = C_BTN_ACTIVE
        saveWrapper.layer.cornerRadius = 22
        saveWrapper.clipsToBounds = true

        let sLabel = UILabel()
        sLabel.text = "✓  Save"
        sLabel.textColor = .white
        sLabel.font = .systemFont(ofSize: 13)
        sLabel.textAlignment = .center
        saveLabel = sLabel

        let spin: UIActivityIndicatorView
        if #available(iOS 13, *) {
            spin = UIActivityIndicatorView(style: .medium)
        } else {
            spin = UIActivityIndicatorView(style: .white)
        }
        spin.color = .white
        spin.hidesWhenStopped = true
        spinner = spin

        let tapSave = UIButton(type: .custom)
        tapSave.addTarget(self, action: #selector(saveTapped), for: .touchUpInside)
        // The visible "✓ Save" is a separate label under this untitled overlay button,
        // so give the button itself the label + automation id.
        tapSave.accessibilityLabel = "Save"
        tapSave.accessibilityIdentifier = "photo_editor_save"
        saveButton = tapSave

        for v in [sLabel, spin, tapSave] as [UIView] {
            v.translatesAutoresizingMaskIntoConstraints = false
            saveWrapper.addSubview(v)
        }
        // Label defines the pill width (20pt H-padding each side) so the button hugs
        // its content instead of stretching — matches Android's wrap_content Save pill.
        saveWrapper.setContentHuggingPriority(.required, for: .horizontal)
        saveWrapper.setContentCompressionResistancePriority(.required, for: .horizontal)
        NSLayoutConstraint.activate([
            sLabel.leadingAnchor.constraint(equalTo: saveWrapper.leadingAnchor, constant: 20),
            sLabel.trailingAnchor.constraint(equalTo: saveWrapper.trailingAnchor, constant: -20),
            sLabel.centerYAnchor.constraint(equalTo: saveWrapper.centerYAnchor),
            spin.centerXAnchor.constraint(equalTo: saveWrapper.centerXAnchor),
            spin.centerYAnchor.constraint(equalTo: saveWrapper.centerYAnchor),
            tapSave.topAnchor.constraint(equalTo: saveWrapper.topAnchor),
            tapSave.bottomAnchor.constraint(equalTo: saveWrapper.bottomAnchor),
            tapSave.leadingAnchor.constraint(equalTo: saveWrapper.leadingAnchor),
            tapSave.trailingAnchor.constraint(equalTo: saveWrapper.trailingAnchor),
            saveWrapper.heightAnchor.constraint(equalToConstant: 44),
        ])

        for v in [close, title, saveWrapper] as [UIView] {
            v.translatesAutoresizingMaskIntoConstraints = false
            header.addSubview(v)
        }
        // Title is centered in the header (Android uses weight-1 centered title);
        // close hugs the left, save hugs the right. Non-overlap guards keep the
        // centered title from colliding with either on narrow widths.
        let titleLead = title.leadingAnchor.constraint(greaterThanOrEqualTo: close.trailingAnchor, constant: 8)
        let titleTrail = title.trailingAnchor.constraint(lessThanOrEqualTo: saveWrapper.leadingAnchor, constant: -8)
        titleLead.priority = .defaultHigh
        titleTrail.priority = .defaultHigh
        NSLayoutConstraint.activate([
            close.leadingAnchor.constraint(equalTo: header.leadingAnchor, constant: 12),
            close.centerYAnchor.constraint(equalTo: header.centerYAnchor),
            close.widthAnchor.constraint(equalToConstant: 44),
            close.heightAnchor.constraint(equalToConstant: 44),

            title.centerXAnchor.constraint(equalTo: header.centerXAnchor),
            title.centerYAnchor.constraint(equalTo: header.centerYAnchor),
            titleLead, titleTrail,

            saveWrapper.trailingAnchor.constraint(equalTo: header.trailingAnchor, constant: -12),
            saveWrapper.centerYAnchor.constraint(equalTo: header.centerYAnchor),
        ])

        return header
    }

    // MARK: - Canvas
    private func buildCanvas() -> UIView {
        let canvas = UIView()
        canvas.backgroundColor = C_BG_DARK
        canvas.clipsToBounds = true

        let dv = DrawingView()
        dv.delegate = self
        dv.translatesAutoresizingMaskIntoConstraints = false
        dv.isAccessibilityElement = true
        dv.accessibilityTraits = .allowsDirectInteraction
        dv.accessibilityIdentifier = "photo_editor_canvas"
        canvas.addSubview(dv)

        canvasLeadingConstraint  = dv.leadingAnchor.constraint(equalTo: canvas.leadingAnchor)
        canvasTrailingConstraint = dv.trailingAnchor.constraint(equalTo: canvas.trailingAnchor)
        NSLayoutConstraint.activate([
            dv.topAnchor.constraint(equalTo: canvas.topAnchor),
            dv.bottomAnchor.constraint(equalTo: canvas.bottomAnchor),
            canvasLeadingConstraint,
            canvasTrailingConstraint,
        ])
        drawingView = dv

        // Color slider — overlaid on the right, hidden until Mark mode
        let cs = ColorSliderView()
        cs.isHidden = true
        cs.translatesAutoresizingMaskIntoConstraints = false
        cs.isAccessibilityElement = true
        cs.accessibilityIdentifier = "photo_editor_color_slider"
        cs.onColorChanged = { [weak self] color in
            guard let self = self else { return }
            self.brushColor = color
            self.brushSizeSliderRef?.brushColor = color
            self.brushSizeSliderRef?.setNeedsDisplay()
        }
        canvas.addSubview(cs)
        NSLayoutConstraint.activate([
            cs.widthAnchor.constraint(equalToConstant: 44),
            cs.heightAnchor.constraint(equalToConstant: 200),
            cs.trailingAnchor.constraint(equalTo: canvas.trailingAnchor, constant: -8),
            cs.centerYAnchor.constraint(equalTo: canvas.centerYAnchor),
        ])
        colorSliderRef = cs

        return canvas
    }

    // MARK: - Mark Panel
    private func buildMarkPanel() -> UIView {
        let panel = panelContainer(hPad: 16)

        // Row 1: Brush size slider
        let sizeSlider = BrushSizeSliderView()
        sizeSlider.brushColor = brushColor
        sizeSlider.translatesAutoresizingMaskIntoConstraints = false
        sizeSlider.isAccessibilityElement = true
        sizeSlider.accessibilityIdentifier = "photo_editor_brush_size_slider"
        sizeSlider.onSizeChanged = { [weak self] size in
            guard let self = self else { return }
            self.brushWidth = size
            self.brushSizeSliderRef?.brushColor = self.brushColor
            self.drawingView?.setNeedsDisplay()
        }
        brushSizeSliderRef = sizeSlider

        // Row 2: Undo / Redo / Done buttons
        let undo  = panelBtn(makePanelLabel("↶", "Undo"), color: C_BTN, action: #selector(undoTapped))
        let redo  = panelBtn(makePanelLabel("↷", "Redo"), color: C_BTN, action: #selector(redoTapped))
        let done  = panelBtn(makePanelLabel("✓", "Done"), color: C_BTN_GREEN, action: #selector(doneTapped))
        undo.accessibilityIdentifier = "photo_editor_undo"
        redo.accessibilityIdentifier = "photo_editor_redo"
        done.accessibilityIdentifier = "photo_editor_done"
        let btnRow = hStack([undo, redo, done], spacing: 8)

        let vStack = UIStackView(arrangedSubviews: [sizeSlider, btnRow])
        vStack.axis = .vertical
        vStack.spacing = 4
        vStack.translatesAutoresizingMaskIntoConstraints = false

        sizeSlider.heightAnchor.constraint(equalToConstant: 44).isActive = true

        pinStack(vStack, to: panel)
        return panel
    }

    // MARK: - Crop Panel
    private func buildCropPanel() -> UIView {
        let panel = panelContainer(hPad: 8, vPad: 10)
        let free  = chipBtn("Free",  key: "free")
        let r1x1  = chipBtn("1:1",   key: "1:1")
        let r4x3  = chipBtn("4:3",   key: "4:3")
        let r16x9 = chipBtn("16:9",  key: "16:9")
        let done  = panelBtnH("✓  Done", color: C_BTN_GREEN, height: 40, action: #selector(cropDoneTapped))
        done.accessibilityIdentifier = "photo_editor_crop_done"
        aspectRatioButtons = ["free": free, "1:1": r1x1, "4:3": r4x3, "16:9": r16x9]
        let stack = hStack([free, r1x1, r4x3, r16x9, done], spacing: 6)
        for btn in [free, r1x1, r4x3, r16x9, done] {
            btn.heightAnchor.constraint(equalToConstant: 40).isActive = true
        }
        pinStack(stack, to: panel)
        return panel
    }

    // MARK: - Flip Panel
    private func buildFlipPanel() -> UIView {
        let panel  = panelContainer(hPad: 16)
        let hFlip  = panelBtn(makePanelLabel("↔", "H-Flip"), color: C_BTN,       action: #selector(hFlipTapped))
        let vFlip  = panelBtn(makePanelLabel("↕", "V-Flip"), color: C_BTN,       action: #selector(vFlipTapped))
        let done   = panelBtn(makePanelLabel("✓", "Done"),   color: C_BTN_GREEN, action: #selector(doneTapped))
        hFlip.accessibilityIdentifier = "photo_editor_flip_horizontal"
        vFlip.accessibilityIdentifier = "photo_editor_flip_vertical"
        done.accessibilityIdentifier  = "photo_editor_flip_done"
        let stack  = hStack([hFlip, vFlip, done], spacing: 8)
        pinStack(stack, to: panel)
        return panel
    }

    // MARK: - Rotate Panel
    private func buildRotatePanel() -> UIView {
        let panel  = panelContainer(hPad: 16)
        let cw     = panelBtn(makePanelLabel("↻", "90°"), color: C_BTN,       action: #selector(rotateCWTapped))
        let ccw    = panelBtn(makePanelLabel("↺", "90°"), color: C_BTN,       action: #selector(rotateCCWTapped))
        let done   = panelBtn(makePanelLabel("✓", "Done"), color: C_BTN_GREEN, action: #selector(doneTapped))
        cw.accessibilityIdentifier   = "photo_editor_rotate_cw"
        ccw.accessibilityIdentifier  = "photo_editor_rotate_ccw"
        done.accessibilityIdentifier = "photo_editor_rotate_done"
        let stack  = hStack([cw, ccw, done], spacing: 8)
        pinStack(stack, to: panel)
        return panel
    }

    // MARK: - Toolbar
    private func buildToolbar() -> UIView {
        let toolbar = UIView()
        toolbar.backgroundColor = C_TOOLBAR
        let icons  = ["✎", "⌗", "⇆", "↻"]
        let labels = ["Mark", "Crop", "Flip", "Rotate"]
        let modes  = [MODE_MARK, MODE_CROP, MODE_FLIP, MODE_ROTATE]

        let stack = UIStackView()
        stack.axis = .horizontal
        stack.distribution = .fillEqually
        stack.translatesAutoresizingMaskIntoConstraints = false
        toolbar.addSubview(stack)
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: toolbar.topAnchor, constant: 4),
            stack.bottomAnchor.constraint(equalTo: toolbar.bottomAnchor, constant: -4),
            stack.leadingAnchor.constraint(equalTo: toolbar.leadingAnchor),
            stack.trailingAnchor.constraint(equalTo: toolbar.trailingAnchor),
        ])

        for i in 0..<4 {
            let slot = buildToolSlot(icon: icons[i], label: labels[i], index: i, mode: modes[i])
            stack.addArrangedSubview(slot)
        }

        if modes.firstIndex(of: MODE_CROP) != nil {
            cropButtonIndex = modes.firstIndex(of: MODE_CROP)
        }
        return toolbar
    }

    private func buildToolSlot(icon: String, label: String, index: Int, mode: Int) -> UIView {
        let slot = UIView()

        let iconLbl = UILabel()
        iconLbl.text = icon + "\u{FE0E}"   // force monochrome (text) glyph, matches Android
        iconLbl.font = .systemFont(ofSize: 22)
        iconLbl.textColor = C_ICON_INACTIVE
        iconLbl.textAlignment = .center

        let textLbl = UILabel()
        textLbl.text = label
        textLbl.font = .systemFont(ofSize: 13)   // match panel button label size
        textLbl.textColor = C_ICON_INACTIVE
        textLbl.textAlignment = .center

        let dot = UIView()
        dot.backgroundColor = C_BTN_ACTIVE
        dot.layer.cornerRadius = 3
        dot.isHidden = true

        let tap = UIButton(type: .custom)
        tap.tag = mode
        tap.addTarget(self, action: #selector(toolTapped(_:)), for: .touchUpInside)
        // Untitled overlay over the icon + text labels — label it so it's findable.
        tap.accessibilityLabel = label
        tap.accessibilityIdentifier = "photo_editor_tool_\(label.lowercased())"

        for v in [iconLbl, textLbl, dot, tap] as [UIView] {
            v.translatesAutoresizingMaskIntoConstraints = false
            slot.addSubview(v)
        }

        NSLayoutConstraint.activate([
            iconLbl.centerXAnchor.constraint(equalTo: slot.centerXAnchor),
            iconLbl.topAnchor.constraint(equalTo: slot.topAnchor, constant: 6),

            textLbl.centerXAnchor.constraint(equalTo: slot.centerXAnchor),
            textLbl.topAnchor.constraint(equalTo: iconLbl.bottomAnchor, constant: 2),

            dot.centerXAnchor.constraint(equalTo: slot.centerXAnchor),
            dot.topAnchor.constraint(equalTo: textLbl.bottomAnchor, constant: 2),
            dot.widthAnchor.constraint(equalToConstant: 6),
            dot.heightAnchor.constraint(equalToConstant: 4),

            tap.topAnchor.constraint(equalTo: slot.topAnchor),
            tap.bottomAnchor.constraint(equalTo: slot.bottomAnchor),
            tap.leadingAnchor.constraint(equalTo: slot.leadingAnchor),
            tap.trailingAnchor.constraint(equalTo: slot.trailingAnchor),
        ])

        toolButtons.append(tap)
        toolIconLabels.append(iconLbl)
        toolTextLabels.append(textLbl)
        toolDots.append(dot)
        return slot
    }

    // MARK: - Mode management
    @objc private func toolTapped(_ sender: UIButton) {
        let mode = sender.tag
        let index = toolButtons.firstIndex(of: sender) ?? 0

        // Crop tool while the cropped preview shows → back to the uncropped image with
        // the previous frame and preset, ready to adjust (matches Android).
        if mode == MODE_CROP && isCropPreviewActive {
            undoCropPreview()
            return
        }
        if editMode == mode && activeToolIndex == index {
            deactivateCurrentMode()
            return
        }
        if isCropPreviewActive && mode != MODE_CROP { commitCropPreview() }

        editMode = mode
        drawingView.editMode = mode
        highlightTool(index: index)

        markPanelView.isHidden   = mode != MODE_MARK
        flipPanelView.isHidden   = mode != MODE_FLIP
        rotatePanelView.isHidden = mode != MODE_ROTATE
        cropPanelView.isHidden   = mode != MODE_CROP

        if mode == MODE_CROP {
            drawingView.initCropRect()
            highlightAspectRatioButton("free")
            cropAspectRatio = 0
            drawingView.cropAspectRatio = 0
            // Apply 24pt horizontal margin for crop handles
            canvasLeadingConstraint.constant  =  24
            canvasTrailingConstraint.constant = -24
            UIView.animate(withDuration: 0.15) { self.view.layoutIfNeeded() }
        } else {
            // Remove crop margin
            canvasLeadingConstraint.constant  = 0
            canvasTrailingConstraint.constant = 0
            UIView.animate(withDuration: 0.15) { self.view.layoutIfNeeded() }
            drawingView.resetZoom()
        }

        // Show color slider only in Mark mode
        colorSliderRef?.isHidden = mode != MODE_MARK

        drawingView.setNeedsDisplay()
    }

    private func deactivateCurrentMode() {
        editMode = MODE_NONE
        drawingView.editMode = MODE_NONE
        drawingView.resetZoom()
        if let i = activeToolIndex {
            toolIconLabels[i].textColor = C_ICON_INACTIVE
            toolTextLabels[i].textColor = C_ICON_INACTIVE
            toolDots[i].isHidden = true
        }
        activeToolIndex = nil
        markPanelView.isHidden   = true
        cropPanelView.isHidden   = true
        flipPanelView.isHidden   = true
        rotatePanelView.isHidden = true
        // Reset crop horizontal margin
        canvasLeadingConstraint.constant  = 0
        canvasTrailingConstraint.constant = 0
        UIView.animate(withDuration: 0.15) { self.view.layoutIfNeeded() }
        // Hide sliders
        colorSliderRef?.isHidden = true
        drawingView.setNeedsDisplay()
    }

    private func highlightTool(index: Int) {
        if let prev = activeToolIndex {
            toolIconLabels[prev].textColor = C_ICON_INACTIVE
            toolTextLabels[prev].textColor = C_ICON_INACTIVE
            toolDots[prev].isHidden = true
        }
        toolIconLabels[index].textColor = .white
        toolTextLabels[index].textColor = .white
        toolDots[index].isHidden = false
        activeToolIndex = index
    }

    // MARK: - Aspect ratio buttons
    // Crop ratios are width / height (applyAspectRatioToRect and constrainToAspectRatio
    // both derive h = w / ratio), so "16:9" and "4:3" are landscape frames.
    private static let aspectRatios: [String: CGFloat] = [
        "free": 0, "1:1": 1, "4:3": 4.0 / 3.0, "16:9": 16.0 / 9.0,
    ]

    private func chipBtn(_ label: String, key: String) -> UIButton {
        let btn = UIButton(type: .custom)
        btn.setTitle(label, for: .normal)
        btn.setTitleColor(C_ICON_INACTIVE, for: .normal)
        btn.titleLabel?.font = .systemFont(ofSize: 13)
        btn.layer.cornerRadius = 20
        btn.layer.borderWidth = 1
        btn.layer.borderColor = C_DIVIDER.cgColor
        btn.backgroundColor = .clear
        btn.contentEdgeInsets = UIEdgeInsets(top: 0, left: 4, bottom: 0, right: 4)
        btn.accessibilityIdentifier = "photo_editor_crop_\(key.replacingOccurrences(of: ":", with: "_"))"
        btn.addTarget(self, action: #selector(aspectRatioTapped(_:)), for: .touchUpInside)
        return btn
    }

    @objc private func aspectRatioTapped(_ sender: UIButton) {
        guard let key = aspectRatioButtons.first(where: { $0.value == sender })?.key else { return }
        let ratio = PhotoEditorViewController.aspectRatios[key] ?? 0
        cropAspectRatio = ratio
        drawingView.cropAspectRatio = ratio
        if ratio > 0 { drawingView.applyAspectRatioToRect(ratio) }
        highlightAspectRatioButton(key)
        drawingView.setNeedsDisplay()
    }

    private func highlightAspectRatioButton(_ key: String) {
        for (k, btn) in aspectRatioButtons {
            let active = k == key
            btn.backgroundColor = active ? C_BTN_ACTIVE : .clear
            btn.layer.borderColor = active ? UIColor.clear.cgColor : C_DIVIDER.cgColor
            btn.setTitleColor(active ? .white : C_ICON_INACTIVE, for: .normal)
        }
    }

    // MARK: - Header actions
    @objc private func closeTapped() {
        guard !isSaving else { return }
        onCancel?()
        dismiss(animated: true)
    }

    @objc private func saveTapped() { saveImage() }

    // MARK: - Panel actions
    @objc private func undoTapped()      { undo() }
    @objc private func redoTapped()      { redo() }
    @objc private func doneTapped()      { deactivateCurrentMode() }
    @objc private func cropDoneTapped()  { applyCropPreview() }
    @objc private func hFlipTapped()     { performFlip(horizontal: true) }
    @objc private func vFlipTapped()     { performFlip(horizontal: false) }
    @objc private func rotateCWTapped()  { performRotate(degrees: 90) }
    @objc private func rotateCCWTapped() { performRotate(degrees: 270) }

    // MARK: - Undo / Redo
    private func undo() {
        if isCropPreviewActive { undoCropPreview(); return }
        guard !strokes.isEmpty else { return }
        undoStack.append(StrokeState(
            paths:  strokes.map { UIBezierPath(cgPath: $0.cgPath) },
            colors: strokeColors,
            widths: strokeWidths
        ))
        strokes.removeLast()
        strokeColors.removeLast()
        strokeWidths.removeLast()
        drawingView.setNeedsDisplay()
    }

    private func redo() {
        guard !undoStack.isEmpty else { return }
        let state = undoStack.removeLast()
        strokes      = state.paths
        strokeColors = state.colors
        strokeWidths = state.widths
        drawingView.setNeedsDisplay()
    }

    // MARK: - Flip
    private func performFlip(horizontal: Bool) {
        guard let img = displayImage else { return }
        if isCropPreviewActive { commitCropPreview() }
        let size = img.size
        let fmt = UIGraphicsImageRendererFormat(); fmt.scale = 1
        displayImage = UIGraphicsImageRenderer(size: size, format: fmt).image { ctx in
            let c = ctx.cgContext
            if horizontal {
                c.translateBy(x: size.width, y: 0)
                c.scaleBy(x: -1, y: 1)
            } else {
                c.translateBy(x: 0, y: size.height)
                c.scaleBy(x: 1, y: -1)
            }
            img.draw(at: .zero)
        }
        let t: CGAffineTransform = horizontal
            ? CGAffineTransform(a: -1, b: 0, c: 0, d:  1, tx: size.width,  ty: 0)
            : CGAffineTransform(a:  1, b: 0, c: 0, d: -1, tx: 0,           ty: size.height)
        strokes.forEach { $0.apply(t) }
        drawingView.setNeedsDisplay()
    }

    // MARK: - Rotate
    private func performRotate(degrees: CGFloat) {
        guard let img = displayImage else { return }
        if isCropPreviewActive { commitCropPreview() }
        let oldW = img.size.width, oldH = img.size.height

        let newSize: CGSize = (degrees == 90 || degrees == 270)
            ? CGSize(width: oldH, height: oldW) : img.size

        let fmt = UIGraphicsImageRendererFormat(); fmt.scale = 1
        displayImage = UIGraphicsImageRenderer(size: newSize, format: fmt).image { ctx in
            let c = ctx.cgContext
            switch Int(degrees) {
            case 90:
                c.translateBy(x: newSize.width, y: 0)
                c.rotate(by: .pi / 2)
            case 180:
                c.translateBy(x: newSize.width, y: newSize.height)
                c.rotate(by: .pi)
            case 270:
                c.translateBy(x: 0, y: newSize.height)
                c.rotate(by: -.pi / 2)
            default: break
            }
            img.draw(at: .zero)
        }

        let t: CGAffineTransform
        switch Int(degrees) {
        case 90:  t = CGAffineTransform(a: 0, b: 1, c: -1, d: 0, tx: oldH, ty: 0)
        case 180: t = CGAffineTransform(a: -1, b: 0, c: 0, d: -1, tx: oldW, ty: oldH)
        case 270: t = CGAffineTransform(a: 0, b: -1, c: 1, d: 0, tx: 0, ty: oldW)
        default:  t = .identity
        }
        strokes.forEach { $0.apply(t) }
        cropRect = CGRect(origin: .zero, size: newSize)
        drawingView.cropRect = cropRect
        drawingView.setNeedsDisplay()
    }

    // MARK: - Crop preview
    private func applyCropPreview() {
        guard let img = displayImage else { return }

        savedCropRect        = cropRect
        savedCropAspectRatio = cropAspectRatio
        preCropImage         = img

        // Composite strokes onto full-res image. Stroke widths are already in image
        // pixels (see strokeFinished), so they match what was shown on screen.
        let fmt = UIGraphicsImageRendererFormat(); fmt.scale = 1
        let composited = UIGraphicsImageRenderer(size: img.size, format: fmt).image { _ in
            img.draw(at: .zero)
            for i in strokes.indices {
                strokeColors[i].setStroke()
                let path = UIBezierPath(cgPath: strokes[i].cgPath)
                path.lineWidth = strokeWidths[i]
                path.lineCapStyle = .round
                path.lineJoinStyle = .round
                path.stroke()
            }
        }

        // Apply crop
        let cr = cropRect
        var cropped: UIImage = composited
        if cr.width > 0 && cr.height > 0 &&
           (cr.minX > 0 || cr.minY > 0 || cr.maxX < img.size.width || cr.maxY < img.size.height),
           let cgCropped = composited.cgImage?.cropping(to: cr) {
            cropped = UIImage(cgImage: cgCropped)
        }

        previewImage = cropped
        isCropPreviewActive = true

        // Show cropped preview
        displayImage = cropped
        editMode = MODE_NONE
        deactivateCurrentMode()
        drawingView.setNeedsDisplay()
    }

    private func undoCropPreview() {
        isCropPreviewActive = false
        // Restore the image as it was under the preview (keeps any rotate/flip done
        // before the crop); fall back to the file only if it's somehow missing.
        if let pre = preCropImage { displayImage = pre } else { loadImage() }
        previewImage = nil
        preCropImage = nil
        cropRect        = savedCropRect
        cropAspectRatio = savedCropAspectRatio
        editMode = MODE_CROP
        drawingView.editMode = MODE_CROP
        drawingView.cropRect = savedCropRect
        drawingView.cropAspectRatio = savedCropAspectRatio
        highlightAspectRatioButton(ratioKey(savedCropAspectRatio))
        markPanelView.isHidden   = true
        flipPanelView.isHidden   = true
        rotatePanelView.isHidden = true
        cropPanelView.isHidden   = false
        colorSliderRef?.isHidden = true
        if let i = toolButtons.firstIndex(where: { $0.tag == MODE_CROP }) {
            highlightTool(index: i)
        }
        // Same 24pt horizontal margin for the crop handles as entering Crop normally
        canvasLeadingConstraint.constant  =  24
        canvasTrailingConstraint.constant = -24
        UIView.animate(withDuration: 0.15) { self.view.layoutIfNeeded() }
        drawingView.setNeedsDisplay()
    }

    private func commitCropPreview() {
        guard isCropPreviewActive, let preview = previewImage else { return }
        displayImage = preview
        committedCropSize = preview.size
        previewImage = nil
        preCropImage = nil
        isCropPreviewActive = false
        cropWasCommitted = true
        strokes.removeAll(); strokeColors.removeAll(); strokeWidths.removeAll(); undoStack.removeAll()
        cropRect = CGRect(origin: .zero, size: preview.size)
        drawingView.cropRect = cropRect
    }

    private func ratioKey(_ ratio: CGFloat) -> String {
        guard ratio > 0 else { return "free" }
        return PhotoEditorViewController.aspectRatios.first(where: { abs($0.value - ratio) < 0.001 })?.key ?? "free"
    }

    // MARK: - Save
    private func setSavingState(_ saving: Bool) {
        isSaving = saving
        DispatchQueue.main.async {
            self.saveLabel.isHidden = saving
            saving ? self.spinner.startAnimating() : self.spinner.stopAnimating()
            self.closeButton.isEnabled = !saving
            self.closeButton.alpha = saving ? 0.5 : 1
            self.toolButtons.forEach { btn in
                btn.isEnabled = !saving
                btn.alpha = saving ? 0.5 : 1
            }
        }
    }

    private func saveImage() {
        guard !isSaving, let img = displayImage else { return }
        setSavingState(true)

        // Snapshot
        let snapshotStrokes  = strokes.map { UIBezierPath(cgPath: $0.cgPath) }
        let snapshotColors   = strokeColors
        let snapshotWidths   = strokeWidths
        let snapshotMode     = editMode
        let snapshotCropRect = cropRect
        let snapshotIsPreview = isCropPreviewActive
        let snapshotPreview  = previewImage
        let snapshotCommitted = cropWasCommitted
        let snapshotCommittedSize = committedCropSize
        let serialized = serializeStrokes()

        var outPath = imagePath
        if outPath.hasPrefix("file://") { outPath = String(outPath.dropFirst(7)) }
        let url = URL(fileURLWithPath: outPath)
        let keepPng = url.pathExtension.lowercased() == "png"
        let outputURL = url.deletingPathExtension().appendingPathExtension(keepPng ? "png" : "jpg")
        let encode: (UIImage) -> Data? = { image in keepPng ? image.pngData() : image.jpegData(compressionQuality: 0.9) }

        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            guard let self = self else { return }
            do {
                // If crop preview active, save it directly
                if snapshotIsPreview, let preview = snapshotPreview {
                    guard let data = encode(preview) else { throw NSError(domain: "PE", code: 1) }
                    try data.write(to: outputURL, options: .atomic)
                    DispatchQueue.main.async {
                        self.onSave?([
                            "imagePath": outputURL.path,
                            "strokes":   "[]",
                            "isCropped": true,
                            "cropWidth":  Int(preview.size.width),
                            "cropHeight": Int(preview.size.height)
                        ])
                        self.dismiss(animated: true)
                    }
                    return
                }

                // Step 1: composite strokes onto full res. Stroke widths are already in
                // image pixels (see strokeFinished), so the stroke keeps the same
                // proportion it had on screen.
                let fmt = UIGraphicsImageRendererFormat(); fmt.scale = 1
                var resultImage = UIGraphicsImageRenderer(size: img.size, format: fmt).image { _ in
                    img.draw(at: .zero)
                    for i in snapshotStrokes.indices {
                        snapshotColors[i].setStroke()
                        let p = UIBezierPath(cgPath: snapshotStrokes[i].cgPath)
                        p.lineWidth = snapshotWidths[i]
                        p.lineCapStyle = .round
                        p.lineJoinStyle = .round
                        p.stroke()
                    }
                }

                // Step 2: apply crop if in crop mode
                var isCropped = false
                var finalCropSize = CGSize.zero
                if snapshotMode == self.MODE_CROP {
                    let cr = snapshotCropRect
                    if cr.width > 0 && cr.height > 0 &&
                       (cr.minX > 0 || cr.minY > 0 ||
                        cr.maxX < img.size.width || cr.maxY < img.size.height),
                       let cgc = resultImage.cgImage?.cropping(to: cr) {
                        resultImage = UIImage(cgImage: cgc)
                        isCropped = true
                        finalCropSize = resultImage.size
                    }
                }

                guard let data = encode(resultImage) else { throw NSError(domain: "PE", code: 2) }
                try data.write(to: outputURL, options: .atomic)

                let finalIsCropped = isCropped || snapshotCommitted
                let finalW = isCropped ? Int(finalCropSize.width) : (snapshotCommitted ? Int(snapshotCommittedSize.width) : 0)
                let finalH = isCropped ? Int(finalCropSize.height) : (snapshotCommitted ? Int(snapshotCommittedSize.height) : 0)

                DispatchQueue.main.async {
                    self.onSave?([
                        "imagePath": outputURL.path,
                        "strokes":   serialized,
                        "isCropped": finalIsCropped,
                        "cropWidth":  finalW,
                        "cropHeight": finalH
                    ])
                    self.dismiss(animated: true)
                }
            } catch {
                DispatchQueue.main.async {
                    self.setSavingState(false)
                    let alert = UIAlertController(title: nil, message: "Failed to save: \(error.localizedDescription)", preferredStyle: .alert)
                    alert.addAction(UIAlertAction(title: "OK", style: .default))
                    self.present(alert, animated: true)
                }
            }
        }
    }

    private func serializeStrokes() -> String {
        var parts: [String] = []
        for i in strokes.indices {
            let c = strokeColors[i]
            var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
            c.getRed(&r, green: &g, blue: &b, alpha: &a)
            let rgb = (Int(r*255) << 16) | (Int(g*255) << 8) | Int(b*255)
            parts.append("{\"color\":\(rgb),\"width\":\(strokeWidths[i])}")
        }
        return "[\(parts.joined(separator: ","))]"
    }

    // MARK: - UI Helpers
    private func roundedButton(color: UIColor, radius: CGFloat) -> UIButton {
        let btn = UIButton(type: .custom)
        btn.backgroundColor = color
        btn.layer.cornerRadius = radius
        btn.clipsToBounds = true
        return btn
    }

    private func panelContainer(hPad: CGFloat = 16, vPad: CGFloat = 8) -> UIView {
        let v = UIView()
        v.backgroundColor = C_TOOLBAR
        v.layoutMargins = UIEdgeInsets(top: vPad, left: hPad, bottom: vPad, right: hPad)
        return v
    }

    private func panelBtn(_ label: NSAttributedString, color: UIColor, action: Selector) -> UIButton {
        let btn = UIButton(type: .custom)
        btn.setAttributedTitle(label, for: .normal)
        btn.setTitleColor(.white, for: .normal)
        btn.backgroundColor = color
        btn.layer.cornerRadius = 18
        btn.clipsToBounds = true
        btn.titleLabel?.numberOfLines = 1
        btn.contentEdgeInsets = UIEdgeInsets(top: 10, left: 4, bottom: 10, right: 4)
        btn.addTarget(self, action: action, for: .touchUpInside)
        return btn
    }

    private func panelBtnH(_ title: String, color: UIColor, height: CGFloat, action: Selector) -> UIButton {
        let btn = UIButton(type: .custom)
        btn.setTitle(title, for: .normal)
        btn.setTitleColor(.white, for: .normal)
        btn.titleLabel?.font = .systemFont(ofSize: 13)
        btn.backgroundColor = color
        btn.layer.cornerRadius = 18
        btn.clipsToBounds = true
        btn.contentEdgeInsets = UIEdgeInsets(top: 0, left: 4, bottom: 0, right: 4)
        btn.addTarget(self, action: action, for: .touchUpInside)
        return btn
    }

    private func makePanelLabel(_ icon: String, _ label: String) -> NSAttributedString {
        let attr = NSMutableAttributedString()
        // Append U+FE0E (text variation selector) so arrows like ↕/↔ render as
        // monochrome glyphs instead of iOS's default color-emoji presentation,
        // matching Android's plain-text icons.
        attr.append(NSAttributedString(string: icon + "\u{FE0E}", attributes: [.font: UIFont.systemFont(ofSize: 19.5), .foregroundColor: UIColor.white]))
        attr.append(NSAttributedString(string: "  \(label)", attributes: [.font: UIFont.systemFont(ofSize: 13), .foregroundColor: UIColor.white]))
        return attr
    }

    private func hStack(_ views: [UIView], spacing: CGFloat) -> UIStackView {
        let s = UIStackView(arrangedSubviews: views)
        s.axis = .horizontal
        s.distribution = .fillEqually
        s.spacing = spacing
        s.translatesAutoresizingMaskIntoConstraints = false
        return s
    }

    private func pinStack(_ stack: UIStackView, to container: UIView) {
        container.addSubview(stack)
        NSLayoutConstraint.activate([
            stack.topAnchor.constraint(equalTo: container.layoutMarginsGuide.topAnchor),
            stack.bottomAnchor.constraint(equalTo: container.layoutMarginsGuide.bottomAnchor),
            stack.leadingAnchor.constraint(equalTo: container.layoutMarginsGuide.leadingAnchor),
            stack.trailingAnchor.constraint(equalTo: container.layoutMarginsGuide.trailingAnchor),
        ])
    }

    private func makeDivider() -> UIView {
        let v = UIView()
        v.backgroundColor = C_DIVIDER
        return v
    }
}

// MARK: - DrawingView delegate conformance
extension PhotoEditorViewController: DrawingViewDelegate {
    var currentImage:      UIImage?        { displayImage }
    var currentMode:       Int             { editMode }
    // While the cropped preview shows, its strokes are already baked into the image
    // (and in pre-crop coordinates), so don't draw them a second time on top.
    var currentStrokes:    [UIBezierPath]  { isCropPreviewActive ? [] : strokes }
    var currentColors:     [UIColor]       { isCropPreviewActive ? [] : strokeColors }
    var currentWidths:     [CGFloat]       { isCropPreviewActive ? [] : strokeWidths }
    var currentCropRect:   CGRect          {
        get { cropRect }
        set { cropRect = newValue }
    }
    var currentCropRatio:  CGFloat         { cropAspectRatio }
    var currentBrushColor: UIColor         { brushColor }
    var currentBrushWidth: CGFloat         { brushWidth }

    func strokeStarted(_ path: UIBezierPath) {
        // path already added by DrawingView before calling
    }
    func strokeFinished(_ path: UIBezierPath) {
        strokes.append(UIBezierPath(cgPath: path.cgPath))
        strokeColors.append(brushColor)
        // Stored in image pixels (like the path), so the stroke keeps the thickness the
        // user saw relative to the photo through rotate/crop and in the saved file.
        strokeWidths.append(brushWidth * drawingView.imagePixelsPerBrushUnit())
        undoStack.removeAll()
    }
    func cropRectChanged(_ rect: CGRect) {
        cropRect = rect
    }
    func constrainAspectRatio(mode: Int) {
        constrainToAspectRatio(mode: mode)
    }
}

// MARK: - Aspect ratio constraint (ported from Android)
private extension PhotoEditorViewController {
    func constrainToAspectRatio(mode: Int) {
        guard cropAspectRatio > 0, let img = displayImage else { return }
        let bW = img.size.width, bH = img.size.height
        let r  = cropAspectRatio

        var l = cropRect.minX, t = cropRect.minY
        var ri = cropRect.maxX, b = cropRect.maxY

        switch mode {
        case 0: // TL: bottom+right anchored
            var w = ri - l; var h = w / r
            if h > b       { h = b;      w = h * r }
            if w > ri      { w = ri;     h = w / r }
            l = ri - w;  t = b - h
        case 1: // TR: bottom+left anchored
            var w = ri - l; var h = w / r
            if h > b       { h = b;         w = h * r }
            if l + w > bW  { w = bW - l;    h = w / r }
            ri = l + w;  t = b - h
        case 2: // BR: top+left anchored
            var w = ri - l; var h = w / r
            if t + h > bH  { h = bH - t;    w = h * r }
            if l + w > bW  { w = bW - l;    h = w / r }
            ri = l + w;  b = t + h
        case 3: // BL: top+right anchored
            var w = ri - l; var h = w / r
            if t + h > bH  { h = bH - t;    w = h * r }
            if w > ri      { w = ri;         h = w / r }
            l = ri - w;  b = t + h
        case 4: // Top edge
            let h = b - t; var w = h * r
            if w > bW { w = bW; t = b - w / r }
            let cx = (l + ri) / 2
            l = cx - w / 2;  ri = cx + w / 2
            if l < 0   { l = 0;  ri = w }
            if ri > bW { ri = bW; l = bW - w }
        case 5: // Right edge
            let w = ri - l; var h = w / r
            if h > bH { h = bH; ri = l + h * r }
            let cy = (t + b) / 2
            t = cy - h / 2;  b = cy + h / 2
            if t < 0   { t = 0;  b = h }
            if b > bH  { b = bH; t = bH - h }
        case 6: // Bottom edge
            let h = b - t; var w = h * r
            if w > bW { w = bW; b = t + w / r }
            let cx = (l + ri) / 2
            l = cx - w / 2;  ri = cx + w / 2
            if l < 0   { l = 0;  ri = w }
            if ri > bW { ri = bW; l = bW - w }
        case 7: // Left edge
            let w = ri - l; var h = w / r
            if h > bH { h = bH; l = ri - h * r }
            let cy = (t + b) / 2
            t = cy - h / 2;  b = cy + h / 2
            if t < 0   { t = 0;  b = h }
            if b > bH  { b = bH; t = bH - h }
        default: break
        }

        cropRect = CGRect(x: l, y: t, width: ri - l, height: b - t)
        drawingView.cropRect = cropRect
    }
}

// MARK: - DrawingView Protocol
protocol DrawingViewDelegate: AnyObject {
    var currentImage:      UIImage?       { get }
    var currentMode:       Int            { get }
    var currentStrokes:    [UIBezierPath] { get }
    var currentColors:     [UIColor]      { get }
    var currentWidths:     [CGFloat]      { get }
    var currentCropRect:   CGRect         { get set }
    var currentCropRatio:  CGFloat        { get }
    var currentBrushColor: UIColor        { get }
    var currentBrushWidth: CGFloat        { get }

    func strokeStarted(_ path: UIBezierPath)
    func strokeFinished(_ path: UIBezierPath)
    func cropRectChanged(_ rect: CGRect)
    func constrainAspectRatio(mode: Int)
}

// MARK: - DrawingView
class DrawingView: UIView {

    weak var delegate: DrawingViewDelegate?

    // Exposed state (VC reads/writes these)
    var editMode: Int = -1
    var cropRect = CGRect.zero
    var cropAspectRatio: CGFloat = 0

    // Current stroke being drawn
    private var currentPath: UIBezierPath?

    // Zoom (mark mode)
    private var zoomTransform = CGAffineTransform.identity
    private var zoomScale: CGFloat = 1
    private var lastPinchFocusX: CGFloat = 0
    private var lastPinchFocusY: CGFloat = 0

    // Crop touch tracking
    private var touchMode: Int = -1
    private var lastImageX: CGFloat = 0
    private var lastImageY: CGFloat = 0
    private var isDraggingCrop = false

    private let cornerSize: CGFloat = 40
    private let edgeSize:   CGFloat = 30

    private var isScaling = false

    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = UIColor(hex: "#000000")
        isMultipleTouchEnabled = true

        let pinch = UIPinchGestureRecognizer(target: self, action: #selector(handlePinch(_:)))
        addGestureRecognizer(pinch)
    }
    required init?(coder: NSCoder) { fatalError() }

    // MARK: - Public helpers called by VC
    func initCropRect() {
        guard let img = delegate?.currentImage else { return }
        cropRect = CGRect(origin: .zero, size: img.size)
    }

    func applyAspectRatioToRect(_ ratio: CGFloat) {
        guard let img = delegate?.currentImage else { return }
        let iW = img.size.width, iH = img.size.height
        let w = iW; let h = w / ratio
        if h <= iH {
            cropRect = CGRect(x: 0, y: 0, width: iW, height: h)
        } else {
            let nW = iH * ratio
            cropRect = CGRect(x: 0, y: 0, width: nW, height: iH)
        }
        delegate?.cropRectChanged(cropRect)
    }

    func resetZoom() {
        zoomTransform = .identity
        zoomScale = 1
        isScaling = false
        setNeedsDisplay()
    }

    /// Image pixels covered by one brush-size unit as currently displayed (the live
    /// stroke is drawn at brushWidth × displayBrushScale points over a fit-scaled image).
    func imagePixelsPerBrushUnit() -> CGFloat {
        guard let img = delegate?.currentImage else { return 1 }
        let s = fitScale(for: img)
        guard s > 0 else { return 1 }
        return (bounds.width / 1080.0) / s
    }

    // MARK: - FIT_CENTER helpers
    private func fitScale(for image: UIImage) -> CGFloat {
        return min(bounds.width / image.size.width, bounds.height / image.size.height)
    }
    private func fitOffset(for image: UIImage) -> CGPoint {
        let s = fitScale(for: image)
        return CGPoint(
            x: (bounds.width  - image.size.width  * s) / 2,
            y: (bounds.height - image.size.height * s) / 2
        )
    }
    private func screenToImage(_ p: CGPoint, image: UIImage) -> CGPoint {
        let s = fitScale(for: image); let o = fitOffset(for: image)
        return CGPoint(x: (p.x - o.x) / s, y: (p.y - o.y) / s)
    }

    // MARK: - Draw
    override func draw(_ rect: CGRect) {
        guard let ctx = UIGraphicsGetCurrentContext(),
              let img = delegate?.currentImage else { return }

        let s  = fitScale(for: img)
        let o  = fitOffset(for: img)
        let iW = img.size.width * s
        let iH = img.size.height * s

        // Apply zoom matrix (mark mode zoom)
        if zoomScale > 1 { ctx.concatenate(zoomTransform) }

        // Draw image
        img.draw(in: CGRect(x: o.x, y: o.y, width: iW, height: iH))

        // Display matrix (image → screen)
        var displayMatrix = CGAffineTransform(a: s, b: 0, c: 0, d: s, tx: o.x, ty: o.y)

        // Brush is calibrated to a 1080-wide reference (matching Android). The on-screen
        // stroke must be the same proportion of the canvas, so scale the point-based
        // lineWidth by (canvasWidth / 1080). Without this, 10pt on a ~390pt canvas is
        // ~2.7× thicker than Android's 10px on a ~1080px canvas.
        let displayBrushScale = bounds.width / 1080.0

        // Strokes only exist on the image (Save draws them onto it), so clip them to
        // the image rect — otherwise ink over the black margin shows but is dropped.
        ctx.saveGState()
        ctx.clip(to: CGRect(x: o.x, y: o.y, width: iW, height: iH))

        // Draw saved strokes (widths are in image pixels, like the paths)
        if let strokes = delegate?.currentStrokes,
           let colors  = delegate?.currentColors,
           let widths  = delegate?.currentWidths {
            for i in strokes.indices {
                let displayPath = UIBezierPath(cgPath: strokes[i].cgPath.copy(using: &displayMatrix)!)
                colors[i].setStroke()
                displayPath.lineWidth = widths[i] * s
                displayPath.lineCapStyle = .round
                displayPath.lineJoinStyle = .round
                displayPath.stroke()
            }
        }

        // Draw current path
        if let cp = currentPath, editMode == 0 { // MODE_MARK
            let dp = UIBezierPath(cgPath: cp.cgPath.copy(using: &displayMatrix)!)
            (delegate?.currentBrushColor ?? .red).setStroke()
            dp.lineWidth = (delegate?.currentBrushWidth ?? 10) * displayBrushScale
            dp.lineCapStyle = .round
            dp.lineJoinStyle = .round
            dp.stroke()
        }
        ctx.restoreGState()

        // Draw crop overlay
        if editMode == 1 { // MODE_CROP
            drawCropOverlay(ctx: ctx, image: img, scale: s, offset: o, imgW: iW, imgH: iH)
        }

        if zoomScale > 1 { ctx.concatenate(zoomTransform.inverted()) }
    }

    private func drawCropOverlay(ctx: CGContext, image: UIImage, scale: CGFloat, offset: CGPoint, imgW: CGFloat, imgH: CGFloat) {
        let cr = CGRect(
            x: cropRect.minX * scale + offset.x,
            y: cropRect.minY * scale + offset.y,
            width:  cropRect.width  * scale,
            height: cropRect.height * scale
        )

        // Dim outside
        ctx.setFillColor(UIColor(red: 0, green: 0, blue: 0, alpha: 0.78).cgColor)
        // Top
        ctx.fill(CGRect(x: offset.x, y: offset.y, width: imgW, height: cr.minY - offset.y))
        // Left
        ctx.fill(CGRect(x: offset.x, y: cr.minY, width: cr.minX - offset.x, height: cr.height))
        // Right
        ctx.fill(CGRect(x: cr.maxX, y: cr.minY, width: (offset.x + imgW) - cr.maxX, height: cr.height))
        // Bottom
        ctx.fill(CGRect(x: offset.x, y: cr.maxY, width: imgW, height: (offset.y + imgH) - cr.maxY))

        // Border — dark outline then white so it's visible on any background
        ctx.setStrokeColor(UIColor(white: 0, alpha: 0.6).cgColor)
        ctx.setLineWidth(5)
        ctx.stroke(cr)
        ctx.setStrokeColor(UIColor.white.cgColor)
        ctx.setLineWidth(3)
        ctx.stroke(cr)

        // Grid (3×3) — dark outline then white
        let cW = cr.width / 3; let cH = cr.height / 3
        for i in 1...2 {
            let x = cr.minX + cW * CGFloat(i)
            let y = cr.minY + cH * CGFloat(i)
            ctx.setLineCap(.butt)
            ctx.setStrokeColor(UIColor(white: 0, alpha: 0.4).cgColor)
            ctx.setLineWidth(3.5)
            ctx.move(to: CGPoint(x: x, y: cr.minY)); ctx.addLine(to: CGPoint(x: x, y: cr.maxY)); ctx.strokePath()
            ctx.move(to: CGPoint(x: cr.minX, y: y)); ctx.addLine(to: CGPoint(x: cr.maxX, y: y)); ctx.strokePath()
            ctx.setStrokeColor(UIColor.white.cgColor)
            ctx.setLineWidth(1.5)
            ctx.move(to: CGPoint(x: x, y: cr.minY)); ctx.addLine(to: CGPoint(x: x, y: cr.maxY)); ctx.strokePath()
            ctx.move(to: CGPoint(x: cr.minX, y: y)); ctx.addLine(to: CGPoint(x: cr.maxX, y: y)); ctx.strokePath()
        }

        // ── WhatsApp-style L-shaped corner brackets ──────────────────────────
        let left   = cr.minX
        let top    = cr.minY
        let right  = cr.maxX
        let bottom = cr.maxY
        let centerX = cr.midX
        let centerY = cr.midY

        let armLen: CGFloat       = 22
        let handleStroke: CGFloat = 3
        let hs = handleStroke / 2  // inset so cap touches — not overflows — the boundary

        // Draw a line segment twice: dark outline first, white on top for any-background contrast
        func seg(_ a: CGPoint, _ b: CGPoint, stroke: CGFloat) {
            ctx.setLineCap(.round)
            ctx.setStrokeColor(UIColor(white: 0, alpha: 0.75).cgColor)
            ctx.setLineWidth(stroke + 4)
            ctx.move(to: a); ctx.addLine(to: b); ctx.strokePath()
            ctx.setStrokeColor(UIColor(red: 255/255, green: 222/255, blue: 66/255, alpha: 1).cgColor)
            ctx.setLineWidth(stroke)
            ctx.move(to: a); ctx.addLine(to: b); ctx.strokePath()
        }

        func drawCorner(joint: CGPoint, hDir: CGFloat, vDir: CGFloat) {
            let jx = joint.x + hDir * hs
            let jy = joint.y + vDir * hs
            seg(CGPoint(x: jx, y: jy), CGPoint(x: jx + hDir * armLen, y: jy),        stroke: handleStroke)
            seg(CGPoint(x: jx, y: jy), CGPoint(x: jx, y: jy + vDir * armLen),        stroke: handleStroke)
        }

        drawCorner(joint: CGPoint(x: left,  y: top),    hDir:  1, vDir:  1)  // TL
        drawCorner(joint: CGPoint(x: right, y: top),    hDir: -1, vDir:  1)  // TR
        drawCorner(joint: CGPoint(x: right, y: bottom), hDir: -1, vDir: -1)  // BR
        drawCorner(joint: CGPoint(x: left,  y: bottom), hDir:  1, vDir: -1)  // BL

        // ── Edge midpoint notch lines ─────────────────────────────────────────
        let notchHalf: CGFloat   = 10
        let notchStroke: CGFloat = 2.5
        let ns = notchStroke / 2

        seg(CGPoint(x: centerX - notchHalf, y: top + ns),    CGPoint(x: centerX + notchHalf, y: top + ns),    stroke: notchStroke)
        seg(CGPoint(x: centerX - notchHalf, y: bottom - ns), CGPoint(x: centerX + notchHalf, y: bottom - ns), stroke: notchStroke)
        seg(CGPoint(x: left + ns,  y: centerY - notchHalf),  CGPoint(x: left + ns,  y: centerY + notchHalf),  stroke: notchStroke)
        seg(CGPoint(x: right - ns, y: centerY - notchHalf),  CGPoint(x: right - ns, y: centerY + notchHalf),  stroke: notchStroke)
    }

    // MARK: - Touch (Mark mode)
    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
        guard editMode == 0 else { // MODE_MARK
            if editMode == 1 { handleCropTouchBegan(touches) } // MODE_CROP
            return
        }
        guard touches.count == 1, !isScaling else { return }
        guard let t = touches.first, let img = delegate?.currentImage else { return }
        let p = unzoomedPoint(t.location(in: self))
        let ip = screenToImage(p, image: img)
        currentPath = UIBezierPath()
        currentPath?.move(to: ip)
    }

    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) {
        guard editMode == 0 else {
            if editMode == 1 { handleCropTouchMoved(touches) }
            return
        }
        guard touches.count == 1, !isScaling else { return }
        guard let t = touches.first, let img = delegate?.currentImage else { return }
        let p = unzoomedPoint(t.location(in: self))
        let ip = screenToImage(p, image: img)
        currentPath?.addLine(to: ip)
        setNeedsDisplay()
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) {
        guard editMode == 0 else {
            if editMode == 1 { handleCropTouchEnded() }
            return
        }
        guard !isScaling else { currentPath = nil; return }
        if let path = currentPath {
            delegate?.strokeFinished(path)
        }
        currentPath = nil
        setNeedsDisplay()
    }

    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) {
        currentPath = nil
        isDraggingCrop = false
        setNeedsDisplay()
    }

    private func unzoomedPoint(_ p: CGPoint) -> CGPoint {
        guard zoomScale > 1 else { return p }
        return p.applying(zoomTransform.inverted())
    }

    // MARK: - Pinch (zoom + crop resize)
    @objc private func handlePinch(_ recognizer: UIPinchGestureRecognizer) {
        guard editMode == 0 || editMode == 1 else { return } // MODE_MARK or MODE_CROP

        if editMode == 1 && cropAspectRatio > 0 { return } // no pinch for locked ratio

        switch recognizer.state {
        case .began:
            isScaling = true
            if editMode == 0 {
                lastPinchFocusX = recognizer.location(in: self).x
                lastPinchFocusY = recognizer.location(in: self).y
            }
            if editMode == 1 { isDraggingCrop = false; touchMode = -1 }
        case .changed:
            let factor = recognizer.scale
            let focus  = recognizer.location(in: self)
            if editMode == 0 {
                // Zoom: scale around focus + pan
                var t = CGAffineTransform.identity
                t = t.translatedBy(x: focus.x, y: focus.y)
                t = t.scaledBy(x: factor, y: factor)
                t = t.translatedBy(x: -focus.x, y: -focus.y)
                zoomTransform = zoomTransform.concatenating(t)
                zoomTransform.tx += (focus.x - lastPinchFocusX)
                zoomTransform.ty += (focus.y - lastPinchFocusY)
                lastPinchFocusX = focus.x; lastPinchFocusY = focus.y
                // Clamp 1x–5x
                let sc = sqrt(zoomTransform.a * zoomTransform.a + zoomTransform.b * zoomTransform.b)
                if sc < 1.0 { zoomTransform = .identity }
                if sc > 5.0 { zoomTransform = zoomTransform.scaledBy(x: 5/sc, y: 5/sc) }
                zoomScale = sqrt(zoomTransform.a * zoomTransform.a + zoomTransform.b * zoomTransform.b)
            } else {
                // Crop resize
                scaleCropRect(factor: factor, focusScreen: focus)
            }
            recognizer.scale = 1.0
            setNeedsDisplay()
        case .ended, .cancelled:
            isScaling = false
        default: break
        }
    }

    private func scaleCropRect(factor: CGFloat, focusScreen: CGPoint) {
        guard let img = delegate?.currentImage else { return }
        let iW = img.size.width, iH = img.size.height
        let s  = fitScale(for: img); let o = fitOffset(for: img)
        let minW = iW * 0.05, minH = iH * 0.05

        let fx = ((focusScreen.x - o.x) / s).clamped(to: 0...iW)
        let fy = ((focusScreen.y - o.y) / s).clamped(to: 0...iH)

        let newL = (fx + (cropRect.minX - fx) * factor).clamped(to: 0...(iW - minW))
        let newR = (fx + (cropRect.maxX - fx) * factor).clamped(to: minW...iW)
        let newT = (fy + (cropRect.minY - fy) * factor).clamped(to: 0...(iH - minH))
        let newB = (fy + (cropRect.maxY - fy) * factor).clamped(to: minH...iH)

        if newR - newL >= minW && newB - newT >= minH {
            cropRect = CGRect(x: newL, y: newT, width: newR - newL, height: newB - newT)
            delegate?.cropRectChanged(cropRect)
        }
    }

    // MARK: - Crop touch handling
    private func handleCropTouchBegan(_ touches: Set<UITouch>) {
        guard let t = touches.first, let img = delegate?.currentImage, !isScaling else { return }
        let p = t.location(in: self)
        let s = fitScale(for: img); let o = fitOffset(for: img)
        let ip = screenToImage(p, image: img)

        let displayCrop = CGRect(
            x: cropRect.minX * s + o.x, y: cropRect.minY * s + o.y,
            width: cropRect.width * s, height: cropRect.height * s
        )
        let cSz = cornerSize * s / img.size.width * img.size.width  // corner radius in screen pts
        let eSz = edgeSize
        let vESz = eSz * 1.5

        touchMode = detectTouchTarget(displayCrop: displayCrop, touchX: p.x, touchY: p.y, cornerR: 20, edgeSize: eSz, vEdgeSize: vESz)
        isDraggingCrop = touchMode >= 0
        lastImageX = ip.x; lastImageY = ip.y
    }

    private func handleCropTouchMoved(_ touches: Set<UITouch>) {
        guard isDraggingCrop, let t = touches.first, let img = delegate?.currentImage, !isScaling else { return }
        let p = t.location(in: self)
        let ip = screenToImage(p, image: img)
        let dX = ip.x - lastImageX, dY = ip.y - lastImageY
        updateCropRect(mode: touchMode, imgX: ip.x, imgY: ip.y, dX: dX, dY: dY, image: img)
        lastImageX = ip.x; lastImageY = ip.y
        delegate?.cropRectChanged(cropRect)
        if cropAspectRatio > 0 && touchMode != 8 { delegate?.constrainAspectRatio(mode: touchMode) }
        setNeedsDisplay()
    }

    private func handleCropTouchEnded() {
        isDraggingCrop = false; touchMode = -1
    }

    private func detectTouchTarget(displayCrop: CGRect, touchX: CGFloat, touchY: CGFloat, cornerR: CGFloat, edgeSize: CGFloat, vEdgeSize: CGFloat) -> Int {
        let corners: [CGPoint] = [
            CGPoint(x: displayCrop.minX, y: displayCrop.minY),
            CGPoint(x: displayCrop.maxX, y: displayCrop.minY),
            CGPoint(x: displayCrop.maxX, y: displayCrop.maxY),
            CGPoint(x: displayCrop.minX, y: displayCrop.maxY),
        ]
        for (i, c) in corners.enumerated() {
            let dist = hypot(touchX - c.x, touchY - c.y)
            if dist <= cornerR { return i }
        }
        // Left edge
        if touchX >= displayCrop.minX - vEdgeSize && touchX <= displayCrop.minX + vEdgeSize
           && touchY >= displayCrop.minY && touchY <= displayCrop.maxY { return 7 }
        // Right edge
        if touchX >= displayCrop.maxX - vEdgeSize && touchX <= displayCrop.maxX + vEdgeSize
           && touchY >= displayCrop.minY && touchY <= displayCrop.maxY { return 5 }
        // Top edge
        if touchY >= displayCrop.minY - edgeSize && touchY <= displayCrop.minY + edgeSize
           && touchX >= displayCrop.minX && touchX <= displayCrop.maxX { return 4 }
        // Bottom edge
        if touchY >= displayCrop.maxY - edgeSize && touchY <= displayCrop.maxY + edgeSize
           && touchX >= displayCrop.minX && touchX <= displayCrop.maxX { return 6 }
        // Center/move
        if displayCrop.contains(CGPoint(x: touchX, y: touchY)) { return 8 }
        return -1
    }

    private func updateCropRect(mode: Int, imgX: CGFloat, imgY: CGFloat, dX: CGFloat, dY: CGFloat, image: UIImage) {
        let iW = image.size.width, iH = image.size.height
        let minW = iW * 0.2, minH = iH * 0.2

        var l = cropRect.minX, t = cropRect.minY, r = cropRect.maxX, b = cropRect.maxY

        switch mode {
        case 0: l = imgX.clamped(to: 0...(r - minW)); t = imgY.clamped(to: 0...(b - minH))
        case 1: r = imgX.clamped(to: (l + minW)...iW); t = imgY.clamped(to: 0...(b - minH))
        case 2: r = imgX.clamped(to: (l + minW)...iW); b = imgY.clamped(to: (t + minH)...iH)
        case 3: l = imgX.clamped(to: 0...(r - minW)); b = imgY.clamped(to: (t + minH)...iH)
        case 4: t = imgY.clamped(to: 0...(b - minH))
        case 5: r = imgX.clamped(to: (l + minW)...iW)
        case 6: b = imgY.clamped(to: (t + minH)...iH)
        case 7: l = imgX.clamped(to: 0...(r - minW))
        case 8:
            let newL = (l + dX).clamped(to: 0...(iW - (r - l)))
            let newT = (t + dY).clamped(to: 0...(iH - (b - t)))
            l = newL; r = newL + (cropRect.width)
            t = newT; b = newT + (cropRect.height)
        default: break
        }
        cropRect = CGRect(x: l, y: t, width: r - l, height: b - t)
    }
}

// MARK: - ColorSliderView
private class ColorSliderView: UIView {
    var onColorChanged: ((UIColor) -> Void)?
    private var thumbFraction: CGFloat = 0
    private let barWidth: CGFloat = 14
    private let thumbRadius: CGFloat = 14
    private let colorSteps = 60

    // Non-opaque + clear background so UIKit clears the context before each draw().
    // Otherwise the default isOpaque=true makes UIKit skip clearing, and the thumb
    // leaves a trail of stale circles as it moves (the "stuttering" artifact).
    override init(frame: CGRect) {
        super.init(frame: frame)
        isOpaque = false
        backgroundColor = .clear
        contentMode = .redraw
    }
    required init?(coder: NSCoder) { fatalError() }

    // Gradient ends at pink/magenta (hue 5/6 = 300°) — visually distinct from red at the top.
    private func colorAt(_ f: CGFloat) -> UIColor {
        let maxHue: CGFloat = 5.0 / 6.0
        return UIColor(hue: f * maxHue, saturation: 1, brightness: 1, alpha: 1)
    }

    override func draw(_ rect: CGRect) {
        guard let ctx = UIGraphicsGetCurrentContext() else { return }
        let cx    = bounds.width / 2
        let barL  = cx - barWidth / 2
        let tr    = thumbRadius
        let top   = tr + 3   // shadow radius is tr+2; +1 safety keeps it inside view bounds
        let bot   = bounds.height - tr - 3
        let gradH = bot - top

        // Build CGGradient with one stop per hue step — single primitive ensures
        // the rounded-cap clip is always honoured and avoids banding.
        var cgColors: [CGColor] = []
        var locs: [CGFloat] = []
        for i in 0...colorSteps {
            let f = CGFloat(i) / CGFloat(colorSteps)
            cgColors.append(colorAt(f).cgColor)
            locs.append(f)
        }
        let colorSpace = CGColorSpaceCreateDeviceRGB()
        guard let gradient = CGGradient(colorsSpace: colorSpace, colors: cgColors as CFArray, locations: locs) else { return }

        // Pill-shaped clip then gradient
        ctx.saveGState()
        ctx.addPath(UIBezierPath(
            roundedRect: CGRect(x: barL, y: top, width: barWidth, height: gradH),
            cornerRadius: barWidth / 2
        ).cgPath)
        ctx.clip()
        ctx.drawLinearGradient(gradient,
            start: CGPoint(x: cx, y: top),
            end:   CGPoint(x: cx, y: bot),
            options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
        ctx.restoreGState()

        // Thumb — colorAt(thumbFraction) is always the exact hue shown in the bar at that y
        let ty = top + thumbFraction * gradH
        ctx.setFillColor(UIColor(red: 0, green: 0, blue: 0, alpha: 0.3).cgColor)
        ctx.addEllipse(in: CGRect(x: cx - tr - 2, y: ty - tr - 2, width: (tr + 2) * 2, height: (tr + 2) * 2))
        ctx.fillPath()
        ctx.setFillColor(UIColor.white.cgColor)
        ctx.addEllipse(in: CGRect(x: cx - tr, y: ty - tr, width: tr * 2, height: tr * 2))
        ctx.fillPath()
        let inner = tr - 3
        ctx.setFillColor(colorAt(thumbFraction).cgColor)
        ctx.addEllipse(in: CGRect(x: cx - inner, y: ty - inner, width: inner * 2, height: inner * 2))
        ctx.fillPath()
    }

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) { move(touches) }
    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) { move(touches) }

    private func move(_ touches: Set<UITouch>) {
        guard let t = touches.first else { return }
        let tr  = thumbRadius
        let top = tr + 3
        let bot = bounds.height - tr - 3
        let y   = t.location(in: self).y
        thumbFraction = ((y - top) / (bot - top)).clamped(to: 0...1)
        onColorChanged?(colorAt(thumbFraction))
        setNeedsDisplay()
    }
}

// MARK: - BrushSizeSliderView
private class BrushSizeSliderView: UIView {
    var onSizeChanged: ((CGFloat) -> Void)?
    private var thumbFraction: CGFloat = 0.19  // default ~10px in 3..40 range
    private let minSize: CGFloat = 3; private let maxSize: CGFloat = 40
    private let padPt: CGFloat = 20
    var brushColor: UIColor = .red  // set from outside for preview dot

    var currentSize: CGFloat { minSize + thumbFraction * (maxSize - minSize) }

    // Non-opaque + clear background so UIKit clears the context before each draw().
    // Otherwise the default isOpaque=true makes UIKit skip clearing, and the thumb
    // leaves a trail of stale circles as it moves (the "stuttering" artifact).
    override init(frame: CGRect) {
        super.init(frame: frame)
        isOpaque = false
        backgroundColor = .clear
        contentMode = .redraw
    }
    required init?(coder: NSCoder) { fatalError() }

    override func draw(_ rect: CGRect) {
        guard let ctx = UIGraphicsGetCurrentContext() else { return }
        let h = bounds.height; let cy = h / 2
        let tl = padPt; let tr2 = bounds.width - padPt; let len = tr2 - tl
        // Tapered track
        let steps = 50
        for i in 0..<steps {
            let f = CGFloat(i) / CGFloat(steps)
            let x0 = tl + f * len; let x1 = tl + (f + 1.0 / CGFloat(steps)) * len
            let sw = CGFloat(2) + f * 12
            ctx.setStrokeColor(UIColor(white: 1, alpha: 0.7).cgColor)
            ctx.setLineWidth(sw)
            ctx.setLineCap(.round)
            ctx.move(to: CGPoint(x: x0, y: cy)); ctx.addLine(to: CGPoint(x: x1, y: cy))
            ctx.strokePath()
        }
        // Thumb
        let tx = tl + thumbFraction * len; let thumbR: CGFloat = 10
        ctx.setFillColor(UIColor(white: 0, alpha: 0.3).cgColor)
        ctx.addEllipse(in: CGRect(x: tx - thumbR - 2, y: cy - thumbR - 2, width: (thumbR+2)*2, height: (thumbR+2)*2)); ctx.fillPath()
        ctx.setFillColor(UIColor.white.cgColor)
        ctx.addEllipse(in: CGRect(x: tx - thumbR, y: cy - thumbR, width: thumbR*2, height: thumbR*2)); ctx.fillPath()
        let dotR = (currentSize / maxSize * thumbR * 0.75).clamped(to: 2...(thumbR - 3))
        ctx.setFillColor(brushColor.cgColor)
        ctx.addEllipse(in: CGRect(x: tx - dotR, y: cy - dotR, width: dotR*2, height: dotR*2)); ctx.fillPath()
    }

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) { move(touches) }
    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) { move(touches) }

    private func move(_ touches: Set<UITouch>) {
        guard let t = touches.first else { return }
        let tl = padPt; let tr2 = bounds.width - padPt
        thumbFraction = ((t.location(in: self).x - tl) / (tr2 - tl)).clamped(to: 0...1)
        onSizeChanged?(currentSize)
        setNeedsDisplay()
    }
}

// MARK: - Comparable clamp helper
private extension Comparable {
    func clamped(to range: ClosedRange<Self>) -> Self {
        return min(max(self, range.lowerBound), range.upperBound)
    }
}
