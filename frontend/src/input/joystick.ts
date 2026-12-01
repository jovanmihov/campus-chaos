import { toAppAxes } from '../rotation';

// On-screen stick for touch screens. CSS shows it only on coarse pointers.
const REACH = 40; // px the knob can travel from the centre
const DEADZONE = 0.4; // share of REACH an axis needs before it counts; gives 8 directions

let dx = 0;
let dy = 0;

/** -1, 0 or 1 on each axis, same shape as MovementKeys.direction() */
export function joystickDirection(): { dx: number; dy: number } {
  return { dx, dy };
}

export function mountJoystick(base: HTMLElement): void {
  const knob = base.querySelector<HTMLElement>('.joystick__knob');
  if (!knob) {
    throw new Error('.joystick__knob element not found');
  }
  let pointerId: number | null = null;

  const move = (event: PointerEvent): void => {
    if (event.pointerId !== pointerId) return;
    const rect = base.getBoundingClientRect();
    let { x, y } = toAppAxes(event.clientX - (rect.left + rect.width / 2), event.clientY - (rect.top + rect.height / 2));
    const length = Math.hypot(x, y);
    if (length > REACH) {
      x *= REACH / length;
      y *= REACH / length;
    }
    knob.style.transform = `translate(${x}px, ${y}px)`;
    dx = Math.abs(x) > REACH * DEADZONE ? Math.sign(x) : 0;
    dy = Math.abs(y) > REACH * DEADZONE ? Math.sign(y) : 0;
  };

  const release = (event: PointerEvent): void => {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
    dx = dy = 0;
    knob.style.transform = '';
  };

  base.addEventListener('pointerdown', (event) => {
    if (pointerId !== null) return;
    pointerId = event.pointerId;
    base.setPointerCapture(pointerId);
    move(event);
  });
  base.addEventListener('pointermove', move);
  base.addEventListener('pointerup', release);
  base.addEventListener('pointercancel', release);
}
