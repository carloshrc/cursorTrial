const held = new Set();
const pressed = new Set();

window.addEventListener("keydown", (event) => {
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) {
    event.preventDefault();
  }
  if (!held.has(event.code)) pressed.add(event.code);
  held.add(event.code);
});

window.addEventListener("keyup", (event) => {
  held.delete(event.code);
});

window.addEventListener("blur", () => {
  held.clear();
  pressed.clear();
});

export function endFrame() {
  pressed.clear();
}

export function blankInput() {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    punch: false,
    kick: false,
    special: false,
  };
}

export function playerOne() {
  return {
    left: held.has("KeyA"),
    right: held.has("KeyD"),
    up: pressed.has("KeyW"),
    down: held.has("KeyS"),
    punch: pressed.has("KeyJ"),
    kick: pressed.has("KeyK"),
    special: pressed.has("KeyL"),
  };
}

export function playerTwo() {
  return {
    left: held.has("ArrowLeft"),
    right: held.has("ArrowRight"),
    up: pressed.has("ArrowUp"),
    down: held.has("ArrowDown"),
    punch: pressed.has("Digit1") || pressed.has("Numpad1"),
    kick: pressed.has("Digit2") || pressed.has("Numpad2"),
    special: pressed.has("Digit3") || pressed.has("Numpad3"),
  };
}

export function menuConfirm() {
  return pressed.has("Enter") || pressed.has("Space") || pressed.has("KeyJ") || pressed.has("Digit1") || pressed.has("Numpad1");
}

export function menuUp() {
  return pressed.has("KeyW") || pressed.has("ArrowUp");
}

export function menuDown() {
  return pressed.has("KeyS") || pressed.has("ArrowDown");
}

export function menuLeft() {
  return pressed.has("KeyA") || pressed.has("ArrowLeft");
}

export function menuRight() {
  return pressed.has("KeyD") || pressed.has("ArrowRight");
}

export function p1Left() {
  return pressed.has("KeyA");
}

export function p1Right() {
  return pressed.has("KeyD");
}

export function p1Confirm() {
  return pressed.has("KeyJ") || pressed.has("Enter");
}

export function p2Left() {
  return pressed.has("ArrowLeft");
}

export function p2Right() {
  return pressed.has("ArrowRight");
}

export function p2Confirm() {
  return pressed.has("Digit1") || pressed.has("Numpad1");
}

export function backPressed() {
  return pressed.has("Escape") || pressed.has("Backspace");
}

export function altAction() {
  return pressed.has("KeyK") || pressed.has("Digit2") || pressed.has("Numpad2");
}
