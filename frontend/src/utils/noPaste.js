// "Confirm new password" must be typed, not pasted or dropped, so a mistyped
// password is not copied twice. onBlocked() shows the message.
export const typeAgainMessage = "Type your password again.";

export const noPasteProps = (onBlocked) => ({
  onPaste: (event) => {
    event.preventDefault();
    onBlocked();
  },
  onDrop: (event) => {
    event.preventDefault();
    onBlocked();
  },
});
