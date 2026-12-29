import { render, screen, fireEvent } from "@testing-library/react";
import App from "./App";

test("renders the landing page with an APK download option", () => {
  render(<App />);
  expect(
    screen.getByRole("heading", { name: /conversations that feel instant/i })
  ).toBeInTheDocument();
  const downloads = screen.getAllByRole("link", { name: /download.*apk/i });
  expect(downloads.length).toBeGreaterThan(0);
  expect(downloads[0].getAttribute("href")).toMatch(/ChatMobile-release\.apk$/);
});

test("opens the auth screen from the landing page", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /open web chat/i }));
  expect(screen.getByRole("heading", { name: /chatter/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /back to home/i })).toBeInTheDocument();
});
