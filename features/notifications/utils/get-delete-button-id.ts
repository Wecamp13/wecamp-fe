// Lets the dialog return the focus to the row it was opened from, also in
// browsers that do not focus a button on click.
export function getDeleteButtonId(notificationId: string): string {
  return `delete-notification-${notificationId}`;
}
