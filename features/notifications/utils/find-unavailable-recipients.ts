import userApi from "@/features/users/api/user.api";
import { ApiError } from "@/lib/errors";
import type { NotificationRecipient } from "../schemas/send-notification.schema";

// The API refuses the whole list without telling who is the problem.
export async function findUnavailableRecipients(
  recipients: NotificationRecipient[],
): Promise<NotificationRecipient[]> {
  const isUnavailable = await Promise.all(
    recipients.map(({ id }) =>
      userApi.detail(id, { skipErrorToast: true }).then(
        ({ data }) => !data.is_active,
        (error) => error instanceof ApiError && error.statusCode === 404,
      ),
    ),
  );

  return recipients.filter((_, index) => isUnavailable[index]);
}
