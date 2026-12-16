// ImanPad / ImanClock Mode is a per-device switch. The full-screen
// multiple displays only show when this mode is enabled on the device:
// either the free ImanPad/Clock Mode toggle, or Official Mode (Masjid Plus,
// which also turns ImanPad/Clock Mode on).
export function isImanPadClockModeEnabled(): boolean {
  try {
    return (
      localStorage.getItem("imanpadMode") === "on" ||
      localStorage.getItem("officialImanPad") === "on"
    );
  } catch {
    return false;
  }
}

export function setImanPadClockMode(on: boolean) {
  try {
    localStorage.setItem("imanpadMode", on ? "on" : "off");
    // Turning the mode off also turns Official Mode off, so the display
    // really hides instead of staying enabled through the other toggle.
    if (!on) localStorage.setItem("officialImanPad", "off");
  } catch {
    /* ignore */
  }
}
