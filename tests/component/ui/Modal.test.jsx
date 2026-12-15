import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  beforeAll,
  afterAll,
} from "vitest";

import {
  render,
  screen,
  fireEvent,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import Modal from "@/components/ui/Modal";

const showModal = vi.fn(function () {
  this.setAttribute("open", "");
});

const close = vi.fn(function () {
  this.removeAttribute("open");
});

const dialogPrototype = HTMLDialogElement.prototype;

const originalShowModal = Object.getOwnPropertyDescriptor(
  dialogPrototype,
  "showModal"
);

const originalClose = Object.getOwnPropertyDescriptor(
  dialogPrototype,
  "close"
);

beforeAll(() => {
  Object.defineProperty(dialogPrototype, "showModal", {
    configurable: true,
    writable: true,
    value: showModal,
  });

  Object.defineProperty(dialogPrototype, "close", {
    configurable: true,
    writable: true,
    value: close,
  });
});

afterAll(() => {
  if (originalShowModal) {
    Object.defineProperty(
      dialogPrototype,
      "showModal",
      originalShowModal
    );
  } else {
    delete dialogPrototype.showModal;
  }

  if (originalClose) {
    Object.defineProperty(
      dialogPrototype,
      "close",
      originalClose
    );
  } else {
    delete dialogPrototype.close;
  }
});

beforeEach(() => {
  vi.clearAllMocks();
});

function TestModal({
  open = true,
  onClose = vi.fn(),
  dismissible = true,
} = {}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={dismissible}
    >
      <Modal.Header>
        <Modal.Title>Test Modal</Modal.Title>
        <Modal.Close />
      </Modal.Header>

      <Modal.Body>
        <p>Modal content</p>
      </Modal.Body>

      <Modal.Footer>
        <button type="button">
          Confirm
        </button>
      </Modal.Footer>
    </Modal>
  );
}

describe("Modal compound component", () => {
  it("opens the dialog when open is true", () => {
    render(<TestModal />);

    expect(
      screen.getByRole("dialog")
    ).toBeVisible();

    expect(showModal).toHaveBeenCalled();
  });

  it("does not show the dialog when open is false", () => {
    render(<TestModal open={false} />);

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();

    expect(showModal).not.toHaveBeenCalled();
  });

  it("renders the compound component content", () => {
    render(<TestModal />);

    expect(
      screen.getByText("Test Modal")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Modal content")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Confirm",
      })
    ).toBeInTheDocument();
  });

  it("associates the modal title with the dialog", () => {
    render(<TestModal />);

    expect(
      screen.getByRole("dialog", {
        name: "Test Modal",
      })
    ).toBeInTheDocument();
  });

  it("calls onClose when the close button is clicked", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <TestModal onClose={onClose} />
    );

    await user.click(
      screen.getByRole("button", {
        name: "Close modal",
      })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("requests dismissal on a native cancel event", () => {
    const onClose = vi.fn();

    render(
      <TestModal onClose={onClose} />
    );

    fireEvent(
      screen.getByRole("dialog"),
      new Event("cancel", {
        cancelable: true,
      })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("requests dismissal when the backdrop is clicked", () => {
    const onClose = vi.fn();

    render(
      <TestModal onClose={onClose} />
    );

    fireEvent.click(
      screen.getByRole("dialog")
    );

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("does not dismiss when content is clicked", () => {
    const onClose = vi.fn();

    render(
      <TestModal onClose={onClose} />
    );

    fireEvent.click(
      screen.getByText("Modal content")
    );

    expect(onClose).not.toHaveBeenCalled();
  });

  it("prevents dismissal when dismissible is false", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <TestModal
        onClose={onClose}
        dismissible={false}
      />
    );

    const dialog = screen.getByRole("dialog");

    const closeButton = screen.getByRole("button", {
      name: "Close modal",
    });

    expect(closeButton).toBeDisabled();

    await user.click(closeButton);

    fireEvent.click(dialog);

    fireEvent(
      dialog,
      new Event("cancel", {
        cancelable: true,
      })
    );

    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes when the controlled open prop becomes false", () => {
    const { rerender } = render(
      <TestModal open={true} />
    );

    rerender(
      <TestModal open={false} />
    );

    expect(close).toHaveBeenCalled();

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();
  });
});