import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect, useRef, useState } from "react";
import { Modal } from "./Modal";

// like the quick edit form, which focuses its first input itself
function FocusedInput() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return <input ref={ref} aria-label="Title" />;
}

function Example() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <button>Behind the dialog</button>
      <Modal open={open} title="Delete product?" onClose={close}>
        <FocusedInput />
        <button onClick={close}>Cancel</button>
        <button>Delete</button>
      </Modal>
    </>
  );
}

describe("Modal", () => {
  it("keeps the focus inside while open", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByLabelText("Title")).toHaveFocus();

    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", { name: "Delete" })).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText("Title")).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Delete" })).toHaveFocus();
  });

  it("closes with Escape and gives the focus back to the button that opened it", async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open" })).toHaveFocus();
  });
});
