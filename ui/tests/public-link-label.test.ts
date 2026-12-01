import { describe, expect, test } from "vitest";
import { publicLinkLabel } from "../src/lib/url";

describe("publicLinkLabel", () => {
  test("a GitHub owner/repo URL is a repository", () => {
    expect(publicLinkLabel("https://github.com/NEARBuilders/nearbuilders.org")).toBe(
      "Repository",
    );
    expect(publicLinkLabel("https://github.com/near/docs.git")).toBe("Repository");
  });

  test("a GitHub organization homepage is not labeled as a repository", () => {
    expect(publicLinkLabel("https://github.com/near")).toBe("GitHub");
    expect(publicLinkLabel("https://github.com/Pingpayio/")).toBe("GitHub");
  });

  test("a Google Doc is a document", () => {
    expect(
      publicLinkLabel(
        "https://docs.google.com/document/d/1nQNOH3km4OHdoPsGQ25xM6HdM_MtjHi5vWXqSZd67yw",
      ),
    ).toBe("Document");
    expect(publicLinkLabel("https://drive.google.com/drive/folders/abc")).toBe("Document");
  });

  test("any other http URL stays a generic link", () => {
    expect(publicLinkLabel("https://multiagency.ai")).toBe("Link");
    expect(publicLinkLabel("not a url")).toBe("Link");
  });
});
