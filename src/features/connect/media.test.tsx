import { describe, expect, it } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { demoBranches, demoEmployees } from "./demo";
import { getBranchImage, getEmployeeAvatar, getCallerAvatar } from "./media";
import { Avatar } from "./common";
import { ConnectProvider } from "./store";
import { Management } from "./management";
import { Calls } from "./operations";

describe("MY CONNECT visual media helpers and UI", () => {
  it("assigns a unique office photograph to every existing branch", () => {
    const urls = demoBranches.map((b) => getBranchImage(b));
    expect(urls).toHaveLength(demoBranches.length);
    expect(new Set(urls).size).toBe(demoBranches.length);
    for (const url of urls) {
      expect(url).toMatch(/^\/images\/branches\/.+\.jpg$/);
    }
  });

  it("returns profile avatars for existing employees and undefined for unmapped records", () => {
    for (const emp of demoEmployees) {
      expect(getEmployeeAvatar(emp)).toMatch(/^\/images\/avatars\/e\d+\.jpg$/);
    }
    expect(getEmployeeAvatar({ id: "E999", name: "New Hire" })).toBeUndefined();
  });

  it("falls back to initials for unmapped or manual callers and when an image fails to load", () => {
    expect(getCallerAvatar({ name: "Manual call" })).toBeUndefined();

    const { rerender } = render(<Avatar name="New Lead" />);
    expect(screen.getByText("NL")).toBeInTheDocument();

    rerender(<Avatar name="Priya Sharma" src="/images/avatars/e002.jpg" active />);
    const img = screen.getByRole("img", { name: "Priya Sharma" });
    expect(img).toHaveAttribute("src", "/images/avatars/e002.jpg");
    fireEvent.error(img);
    expect(screen.getByText("PS")).toBeInTheDocument();
  });

  it("renders branch cards with unique photographs and opens the branch detail modal", () => {
    render(
      <ConnectProvider>
        <Management entity="branches" />
      </ConnectProvider>,
    );

    const cardImgs = demoBranches.map((b) =>
      screen.getByRole("img", { name: `${b.name} corporate office building` }),
    );
    expect(cardImgs).toHaveLength(demoBranches.length);

    fireEvent.click(screen.getByRole("button", { name: "Inspect Bengaluru branch" }));
    expect(screen.getByText("Bengaluru Branch")).toBeInTheDocument();
    expect(screen.getByText("Branch administrator")).toBeInTheDocument();
  });

  it("renders employee profile pictures in employee management", () => {
    render(
      <ConnectProvider>
        <Management entity="employees" />
      </ConnectProvider>,
    );

    expect(screen.getByRole("img", { name: "Ananya Iyer" })).toHaveAttribute(
      "src",
      "/images/avatars/e004.jpg",
    );
  });

  it("displays agent and caller avatars during active calls while preserving call controls", async () => {
    render(
      <ConnectProvider>
        <Calls search="Aarav Mehta" />
      </ConnectProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Call" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "End call" })).toBeInTheDocument();
    });

    expect(screen.getAllByRole("img", { name: "Alex Morgan" }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole("img", { name: "Aarav Mehta" }).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole("button", { name: "End call" }));

    await waitFor(() => {
      expect(screen.getByText("Call disposition")).toBeInTheDocument();
    });
  });
});
