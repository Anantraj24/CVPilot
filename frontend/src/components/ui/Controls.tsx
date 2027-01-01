import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import { useState, type ButtonHTMLAttributes, type ReactNode } from "react";

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "text-link";
}) {
  return (
    <button type="button" className={variant + " " + className} {...props} />
  );
}
export function IconButton({
  label,
  children,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className="icon-button"
      aria-label={label}
      title={label}
      {...props}
    >
      {children}
    </button>
  );
}
export function Card({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="panel form-stack">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
export function Overlay({
  title,
  children,
  drawer = false,
}: {
  title: string;
  children: ReactNode;
  drawer?: boolean;
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button>{drawer ? "Open drawer" : "Open dialog"}</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content
          className={"dialog-content form-stack" + (drawer ? " ui-drawer" : "")}
        >
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Description>
            Preview this workspace control.
          </Dialog.Description>
          {children}
          <Dialog.Close asChild>
            <Button>Close</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function TabExample() {
  return (
    <Tabs.Root defaultValue="preview">
      <Tabs.List aria-label="Example tabs" className="actions">
        <Tabs.Trigger value="preview" className="secondary">
          Preview
        </Tabs.Trigger>
        <Tabs.Trigger value="details" className="secondary">
          Details
        </Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="preview">Preview panel</Tabs.Content>
      <Tabs.Content value="details">Details panel</Tabs.Content>
    </Tabs.Root>
  );
}
export function Notice({
  kind,
  children,
}: {
  kind: "empty" | "error" | "status";
  children: ReactNode;
}) {
  return (
    <div
      className={
        kind === "empty" ? "empty" : kind === "error" ? "error-box" : "panel"
      }
      role={
        kind === "error" ? "alert" : kind === "status" ? "status" : undefined
      }
    >
      {children}
    </div>
  );
}
export function ToastExample() {
  const [message, setMessage] = useState("");
  return (
    <>
      <Button onClick={() => setMessage("Example action saved.")}>
        Show status
      </Button>
      <span role="status">{message}</span>
    </>
  );
}
