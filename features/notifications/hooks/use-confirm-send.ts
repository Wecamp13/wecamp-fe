"use client";

import { useEffect, useRef, useState } from "react";

interface ConfirmSendOptions<Draft> {
  // Resolves with the number of people who were notified.
  send: (draft: Draft) => Promise<number>;
  // `hasLeft` stays true for someone who left and came back meanwhile.
  onSent: (
    count: number,
    draft: Draft,
    user: { hasLeft: boolean; isOnScreen: boolean },
  ) => void;
  onFailed: (error: unknown, draft: Draft, isOnScreen: boolean) => void;
}

// Asks before sending, and sends exactly once per confirmation.
export function useConfirmSend<Draft extends object>({
  send,
  onSent,
  onFailed,
}: ConfirmSendOptions<Draft>) {
  // What the dialog describes is exactly what gets sent.
  const [draft, setDraft] = useState<Draft | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSending, setIsSending] = useState(false);
  // A second click can arrive before the button is drawn as disabled.
  const sendingRef = useRef(false);
  // The dialog can still be clicked while it fades out, after the answer. Every
  // confirmation has its own draft, so one draft is one request.
  const sentDraft = useRef<Draft | null>(null);
  const focusAfterDialog = useRef<string | null>(null);

  // Next.js keeps this page alive after leaving it. The answer to a request can
  // then arrive while the user is somewhere else.
  const isOnScreen = useRef(false);
  const hasLeftSinceSending = useRef(false);
  useEffect(() => {
    isOnScreen.current = true;
    return () => {
      isOnScreen.current = false;
      hasLeftSinceSending.current = true;
      setIsConfirming(false);
    };
  }, []);

  // `values` has to be a new object every time.
  function askToConfirm(values: Draft) {
    focusAfterDialog.current = null;
    setDraft(values);
    setIsConfirming(true);
  }

  async function confirmSend() {
    if (!draft || sendingRef.current || sentDraft.current === draft) return;
    sendingRef.current = true;
    sentDraft.current = draft;
    hasLeftSinceSending.current = false;
    setIsSending(true);

    try {
      const count = await send(draft);
      onSent(count, draft, {
        hasLeft: hasLeftSinceSending.current,
        isOnScreen: isOnScreen.current,
      });
    } catch (error) {
      onFailed(error, draft, isOnScreen.current);
    } finally {
      sendingRef.current = false;
      setIsSending(false);
      setIsConfirming(false);
    }
  }

  return {
    draft,
    isSending,
    askToConfirm,
    // The element to focus once the dialog is closed, instead of the one that
    // opened it.
    focusAfterClosing: (elementId: string) => {
      focusAfterDialog.current = elementId;
    },
    dialogProps: {
      open: isConfirming,
      onOpenChange: setIsConfirming,
      isSending,
      onConfirm: () => void confirmSend(),
      finalFocus: () =>
        focusAfterDialog.current
          ? document.getElementById(focusAfterDialog.current)
          : true,
    },
  };
}
