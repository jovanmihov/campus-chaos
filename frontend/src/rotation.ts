import Phaser from 'phaser';

// Must match the media query in style.css that turns #app 90° clockwise
export const rotated = window.matchMedia('(pointer: coarse) and (orientation: portrait)');

/** Converts a screen offset into #app's own (possibly rotated) axes */
export function toAppAxes(x: number, y: number): { x: number; y: number } {
  return rotated.matches ? { x: y, y: -x } : { x, y };
}

// Phaser measures with getBoundingClientRect, which returns the turned box, so it would
// size the canvas and place taps as if the screen were still upright. Call before new Phaser.Game.
export function patchPhaserForRotation(): void {
  const scaleProto = Phaser.Scale.ScaleManager.prototype;
  const getParentBounds = scaleProto.getParentBounds;
  scaleProto.getParentBounds = function (this: Phaser.Scale.ScaleManager): boolean {
    if (!rotated.matches || !this.parent) return getParentBounds.call(this);
    // clientWidth/Height ignore transforms, so they are the unturned size
    const { clientWidth, clientHeight } = this.parent as HTMLElement;
    if (this.parentSize.width === clientWidth && this.parentSize.height === clientHeight) return false;
    this.parentSize.setSize(clientWidth, clientHeight);
    return true;
  };

  const inputProto = Phaser.Input.InputManager.prototype;
  const transformPointer = inputProto.transformPointer;
  inputProto.transformPointer = function (this: Phaser.Input.InputManager, pointer, pageX, pageY, wasMove): void {
    if (!rotated.matches) return transformPointer.call(this, pointer, pageX, pageY, wasMove);
    const bounds = this.scaleManager.canvasBounds; // the turned box, in page coordinates
    const { width, height } = this.scaleManager.gameSize;
    // shortcut: skips pointer smoothing, which is off (smoothFactor 0) unless a scene turns it on
    pointer.prevPosition.copy(pointer.position);
    pointer.position.set(
      ((pageY - bounds.top) * width) / bounds.height,
      ((bounds.right - pageX) * height) / bounds.width
    );
  };
}
