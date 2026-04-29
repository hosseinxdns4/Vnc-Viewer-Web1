{pkgs}: {
  deps = [
    pkgs.chromium
    pkgs.wget
    pkgs.xorg.xrandr
    pkgs.xorg.xauth
    pkgs.fluxbox
    pkgs.xterm
    pkgs.tigervnc
  ];
}
