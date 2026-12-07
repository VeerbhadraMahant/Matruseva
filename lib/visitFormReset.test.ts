// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const save = vi.fn();
vi.mock("@/components/offlineActions", () => ({ saveVisitAction: () => save }));
vi.mock("@/components/VoiceScribeModal", () => ({ VoiceScribeModal: () => null }));
vi.mock("@/lib/i18n/provider", () => ({ useT: () => (key: string) => key, useLocale: () => "en" }));

import { VisitForm } from "@/components/VisitForm";

afterEach(() => {
  cleanup();
  save.mockReset();
});

describe("VisitForm", () => {
  it("clears the form after a successful save so Save cannot create a duplicate", async () => {
    save.mockResolvedValue({ error: null });
    render(createElement(VisitForm, { patientId: "p1" }));
    const hb = screen.getByLabelText("visits.form.hb") as HTMLInputElement;
    fireEvent.change(hb, { target: { value: "8.5" } });
    expect(screen.getByText(/clinical\.flag\.hb_moderate/)).toBeTruthy();

    fireEvent.submit(hb.form!);
    await waitFor(() => expect(hb.value).toBe(""));
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("keeps what was typed when the save returns an error", async () => {
    save.mockResolvedValue({ error: "nope" });
    render(createElement(VisitForm, { patientId: "p1" }));
    const hb = screen.getByLabelText("visits.form.hb") as HTMLInputElement;
    fireEvent.change(hb, { target: { value: "8.5" } });

    fireEvent.submit(hb.form!);
    await screen.findByText("nope");
    expect(hb.value).toBe("8.5");
  });
});
