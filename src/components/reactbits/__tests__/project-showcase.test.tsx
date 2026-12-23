import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ImgHTMLAttributes } from "react";
import { LiquidDrag, type LiquidDragItem } from "../liquid-drag";
import { AccordionGallery, type AccordionGalleryItem } from "../accordion-gallery";
import ProjectsPage from "@/app/projects/page";

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean }) => {
    const { fill: _fill, ...rest } = props;
    void _fill;
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...rest} alt={rest.alt ?? ""} />;
  },
}));

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => "/projects",
}));

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === "undefined") {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

describe("LiquidDrag", () => {
  const items: LiquidDragItem[] = [
    { title: "Fitalenta", image: "/Image/FITALENTA.png", subtitle: "Web Development · 2026" },
    { title: "SmartAI Refrigerator", image: "/Image/SMARTAI-REFRIGERATOR.png", subtitle: "Web Development · 2026" },
  ];

  it("renders the first slide and advances on next arrow click", () => {
    const onIndexChange = jest.fn();
    const onSettledChange = jest.fn();

    render(
      <LiquidDrag
        items={items}
        onIndexChange={onIndexChange}
        onSettledChange={onSettledChange}
      />
    );

    expect(screen.getByRole("heading", { name: "Fitalenta" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next project" }));

    expect(onIndexChange).toHaveBeenCalledWith(1);
    expect(screen.getByRole("heading", { name: "SmartAI Refrigerator" })).toBeInTheDocument();
  });
});

describe("AccordionGallery", () => {
  const items: AccordionGalleryItem[] = [
    { image: "/Image/detail-smartai/Login-Page.png", label: "01 — LOGIN PAGE" },
    { image: "/Image/detail-smartai/Dashboard-Page.png", label: "02 — DASHBOARD PAGE" },
  ];

  it("renders all items, expands on hover/focus, and triggers onItemClick on active panel", () => {
    const onItemClick = jest.fn();
    render(<AccordionGallery items={items} defaultIndex={0} onItemClick={onItemClick} />);

    const first = screen.getByRole("button", { name: "01 — LOGIN PAGE" });
    const second = screen.getByRole("button", { name: "02 — DASHBOARD PAGE" });

    expect(first).toHaveAttribute("aria-expanded", "true");
    expect(second).toHaveAttribute("aria-expanded", "false");

    fireEvent.mouseEnter(second);
    expect(second).toHaveAttribute("aria-expanded", "true");
    expect(first).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(second);
    expect(onItemClick).toHaveBeenCalledWith(1, second);
  });
});

describe("ProjectsPage with LiquidDrag", () => {
  it("renders Detail button for Fitalenta when settled, updates on next, and filters by discipline", () => {
    render(<ProjectsPage />);

    const detailLink = screen.getByRole("link", { name: /View Detail/i });
    expect(detailLink).toHaveAttribute("href", "/projects/fitalenta");

    fireEvent.click(screen.getByRole("button", { name: "Next project" }));
    expect(screen.getByRole("link", { name: /View Detail/i })).toHaveAttribute(
      "href",
      "/projects/smartai-refrigerator"
    );

    fireEvent.click(screen.getByRole("tab", { name: /Mobile App/i }));
    expect(screen.getByRole("link", { name: /View Detail/i })).toHaveAttribute(
      "href",
      "/projects/ieum"
    );
  });
});
