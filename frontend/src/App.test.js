import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders the auth screen when logged out", () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: /chatter/i })).toBeInTheDocument();
});
