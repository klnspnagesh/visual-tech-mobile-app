# Attachment thumbnail test files

One small sample of each text format the attachment thumbnail reader previews
(`src/components/molecules/ThumbnailReaders/`). Upload them to a work order to
check thumbnails, opening and sharing by hand, or to run the Appium flows in
`visual-tech-appium` (branch `VTM-attachment-thumbnail-reader`, runbook
`test/flows/VTM-attachment-thumbnail-reader.md`), which expect them on
Work order 111 (#401650).

| File | Badge | Opens as |
|------|-------|----------|
| `thumbtest_notes.txt` | TXT | text |
| `thumbtest_service.log` | LOG | text |
| `thumbtest_parts.csv` | CSV | text |
| `thumbtest_readings.tsv` | TSV | text |
| `thumbtest_report.html` | HTML | rendered page (scripts off) |
| `thumbtest_unit.xml` | XML | text |
| `thumbtest_dispatch.eml` | EML | email: subject "Unit down at store 12", Share and Open |
| `thumbtest_settings.json` | JSON | text |
| `thumbtest_config.yml` | YAML | text |
| `thumbtest_controller.ini` | CFG | text |
| `thumbtest_procedure.md` | MD | text |
| `thumbtest_contact.vcf` | VCF | contact fields |
| `thumbtest_pm_visit.ics` | ICS | event fields |
| `thumbtest_letter.rtf` | RTF | text |

The `.eml` keeps CRLF line endings, as real email does (`.gitattributes`).
