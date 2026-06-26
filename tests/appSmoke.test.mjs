import assert from "node:assert/strict";
import test from "node:test";

test("app entry renders the dashboard without crashing on demo gate data", async () => {
  const appRoot = { innerHTML: "" };
  const originalDocument = globalThis.document;

  globalThis.document = {
    querySelector(selector) {
      return selector === "#app" ? appRoot : null;
    },
  };

  try {
    await import(`../src/app/main.js?smoke=${Date.now()}`);
  } finally {
    if (originalDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = originalDocument;
    }
  }

  assert.match(appRoot.innerHTML, /AI 客服工作台/);
  assert.match(appRoot.innerHTML, /商家客服工作台预览/);
  assert.match(appRoot.innerHTML, /商家客服工作台：AI 建议 \+ 人工确认发送/);
  assert.match(appRoot.innerHTML, /人工确认发送/);
  assert.match(appRoot.innerHTML, /automatic_send_allowed=false/);
  assert.match(appRoot.innerHTML, /real_platform_send_allowed=false/);
  assert.match(appRoot.innerHTML, /真实平台发送仍未启用/);
});
