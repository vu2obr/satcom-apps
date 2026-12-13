<p align="center"><img src="docs/img/satcom-icon.png" width="96" alt="Satcom"></p>

# Satcom apps

Free programs for radio amateurs from **Satcom (Saro VU2OBR)**, with our compliments.

| App | For | Download | Manual |
|---|---|---|---|
| **Satcom Spectrum/Network Analyzer 2.1b** | Windows 10/11 + ADALM-Pluto / LibreSDR / NanoVNA | [Satcom-Spectrum-Network-Analyzer-2.1b.zip](https://github.com/vu2obr/satcom-apps/raw/main/docs/downloads/Satcom-Spectrum-Network-Analyzer-2.1b.zip) | [Manual](docs/manuals/Satcom-Spectrum-Network-Analyzer-manual.pdf) · [How-to](docs/manuals/Satcom-Spectrum-Network-Analyzer-HowTo.pdf) |
| **Satcom Pluto patch 1.0** *(beta)* (the Pluto side of the analyzer) | ADALM-Pluto (stock ADI or F5OEO firmware), LibreSDR | [Satcom-Pluto-Patch-1.0.zip](https://github.com/vu2obr/satcom-apps/raw/main/docs/downloads/Satcom-Pluto-Patch-1.0.zip) | PLUTO-INSTALL.txt inside |
| **Satcom Pluto patch 1.0 for LibreSDR** *(beta)* | LibreSDR (Tezuka firmware, SD card or flash) | [Satcom-Pluto-Patch-1.0-LibreSDR.zip](https://github.com/vu2obr/satcom-apps/raw/main/docs/downloads/Satcom-Pluto-Patch-1.0-LibreSDR.zip) | LIBRESDR-INSTALL.txt inside |

*Beta* = first release, please report problems.

All downloads are in the [docs/downloads](docs/downloads) folder.
Web page with pictures: https://vu2obr.github.io/satcom-apps/

**Try Satcom Remote in your browser (demo, simulated radio):** https://vu2obr.github.io/satcom-apps/remote-demo/

**Phone page demo (IC-7300 page for phones):** https://vu2obr.github.io/satcom-apps/remote-demo/phone.html

---

## Satcom Spectrum/Network Analyzer (Windows)

<img src="docs/img/sa-spectrum.jpg" width="640" alt="Spectrum screen">

A Windows program that turns an ADALM-Pluto or LibreSDR into a bench instrument, using the
Satcom Pluto patch, a small program on the radio (no new Pluto firmware).

- **Spectrum** 70-6000 MHz, markers, max hold, CW generator from the TX port
- **Tracking S21** for filters, amplifiers and cables
- **SWR / return loss** with an RF bridge
- **Network** (vector network analyzer) with a NanoVNA-H/H4, NanoVNA V2 / LiteVNA64, or DEMO: Smith chart, markers, calibration, .s1p/.s2p
- **Antenna pattern** with the Pluto, polar and 3D plots, dish efficiency, .ffs export
- **Antenna audio**: hear the sweep (audio modes by Serg UA1CFM, used with his permission)
- **Pluto status** and **Patch upload** (puts the Satcom Pluto patch on the radio)

Start: unzip, run `Satcom Spectrum Network Analyzer v2.1b.exe`, press **DEMO** to try it without a radio.

Pluto: download the **Satcom Pluto patch** (LibreSDR: the LibreSDR version), then in the analyzer click **PATCH UPLOAD > OTHER FILE**,
pick the zip and click **UPLOAD + REBOOT** (steps by hand in PLUTO-INSTALL.txt inside the zip).

---

## Notes

- Windows SmartScreen may warn about a new program: **More info > Run anyway**.

## Licence

These programs are free to download, use and share unchanged. See [LICENSE.md](LICENSE.md).
They include open-source parts; see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

Radio and product names belong to their owners.
