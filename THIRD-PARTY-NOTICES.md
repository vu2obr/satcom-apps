# Third-party notices

The Satcom programs include the following open-source parts. Thanks to their authors.

## Satcom Spectrum/Network Analyzer

Built with PyInstaller as one EXE. It contains:

| Part | Licence | Source |
|---|---|---|
| Python 3.12 | PSF License | https://www.python.org |
| Tcl/Tk (tkinter) | Tcl/Tk licence (BSD style) | https://www.tcl.tk |
| Pillow | MIT-CMU (HPND) | https://python-pillow.org |
| pySerial | BSD 3-Clause | https://github.com/pyserial/pyserial |
| Paramiko | GNU LGPL 2.1 | https://github.com/paramiko/paramiko |
| cryptography, bcrypt, PyNaCl | Apache 2.0 / BSD | https://github.com/pyca |
| PyInstaller bootloader | GPL 2 with bootloader exception | https://pyinstaller.org |

Paramiko is used unchanged as a separate Python package; you can get its source from the link above.

The **Antenna audio** modes come from Serg UA1CFM's *Antenna Calculator PRO* (GNU GPL 3) and are
used in this program with his permission.

## Satcom Pluto patch

The Pluto program (qo100d) is statically linked with:

| Part | Licence | Source |
|---|---|---|
| libiio 0.25 (Analog Devices) | GNU LGPL 2.1 | https://github.com/analogdevicesinc/libiio |
| liquid-dsp 1.6.0 | MIT | https://github.com/jgaeddert/liquid-dsp |
| musl C library | MIT | https://musl.libc.org |

The licence texts and the program's own part as an ARM object file (satcom_pluto_patch.o) with
relink steps are in the `licences` folder of the zip, so it can be relinked with other versions
of the libraries (LGPL 2.1 section 6a). The F5OEO firmware start
script in patch.zip (etc/init.d/S94pluto-mods) is F5OEO's, with one qo100d start line added.
