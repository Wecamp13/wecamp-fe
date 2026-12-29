import { z } from "zod";

// Messages are keys under `notifications.send.errors`.
export const notificationContentSchema = z.object({
  title: z.string().trim().min(1, "title"),
  message: z.string().trim().min(1, "message"),
});

export const sendNotificationSchema = notificationContentSchema
  .extend({
    audience: z.enum(["selected", "everyone"]),
    // The whole person is kept, so that someone chosen on another page or in an
    // earlier search can still be shown.
    recipients: z.array(
      z.object({ id: z.string(), full_name: z.string(), email: z.string() }),
    ),
  })
  .refine(
    ({ audience, recipients }) =>
      audience === "everyone" || recipients.length > 0,
    { path: ["recipients"], message: "recipients" },
  );

export type SendNotificationValues = z.infer<typeof sendNotificationSchema>;
export type NotificationRecipient =
  SendNotificationValues["recipients"][number];
