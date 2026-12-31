import { test, expect, type Page } from "@playwright/test";

test("品牌主页及政策无需登录，打开政策保留授权请求", async ({ page }) => {
  const path = "/login?next=%2Foauth%2Fconsent%3Fauthorization_id%3Dsample";
  await page.goto(path);
  const [info] = await Promise.all([
    page.waitForEvent("popup"),
    page.getByRole("link", { name: /关于通行证/ }).click(),
  ]);
  await expect(page).toHaveURL(path);
  await expect(info.getByRole("heading", { level: 1 })).toHaveText(
    "海月通行证",
  );
  await info.screenshot({ path: "test-results/about.png", fullPage: true });
  await info.setViewportSize({ width: 320, height: 740 });
  await info.screenshot({
    path: "test-results/about-mobile.png",
    fullPage: true,
  });
  for (const [path, title] of [
    ["/about", "海月通行证"],
    ["/privacy", "隐私政策"],
    ["/terms", "服务条款"],
  ]) {
    if (path !== "/about")
      await info.getByRole("navigation").getByText(title).click();
    await expect(info).toHaveURL(path);
    await expect(info.getByRole("heading", { level: 1 })).toHaveText(title);
    expect(
      await info.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
  await info.getByRole("link", { name: "登录通行证" }).click();
  await expect(info.getByLabel("邮箱地址")).toBeVisible();
});

test("第三方登录保留目标，绑定后显示真实身份，取消不影响会话", async ({
  page,
}) => {
  await page.goto("/login?next=%2F%3Fview%3Dsecurity");
  for (const provider of ["Google", "GitHub", "GitLab", "Discord"]) {
    await expect(
      page.getByRole("button", { name: provider, exact: true }),
    ).toBeVisible();
  }
  await page.screenshot({
    path: "test-results/login.png",
    caret: "initial",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Discord" }).click();
  await expect(page).toHaveURL(/\?view=security$/);
  await expect(
    page.locator(".provider-row").filter({ hasText: "Discord" }),
  ).toContainText("已绑定");
  await page.getByRole("button", { name: /绑定 GitLab/ }).click();
  await expect(page.getByRole("status")).toHaveText("已绑定 GitLab。");
  await page.goto("/auth/callback?link=github&error=access_denied");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "已取消绑定。",
  );
  await expect(page.getByRole("button", { name: /绑定 GitHub/ })).toBeVisible();
  await page.getByRole("button", { name: "退出登录" }).click();
  await expect(page.getByLabel("邮箱地址")).toBeVisible();
});

test("授权失败后可继续前往原页面", async ({ page }) => {
  await page.goto(
    "/auth/callback?error=access_denied&next=%2F%3Fview%3Dprofile",
  );
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "已取消授权",
  );
  await page.getByRole("button", { name: "Google" }).click();
  await expect(page).toHaveURL(/\?view=profile$/);
  await expect(page.getByLabel("显示名称")).toBeVisible();
});

test("邮箱验证码登录保留原返回页面，错误验证码可重试", async ({ page }) => {
  await page.goto("/login?next=%2F%3Fview%3Dprofile&error=callback");
  await page.getByRole("button", { name: "使用邮箱验证码登录" }).click();
  await expect(page.getByText("验证码只会发送到主邮箱。")).toBeVisible();
  await expect(page.getByLabel("主邮箱地址")).toBeVisible();
  for (const name of ["Google", "GitHub"])
    await expect(page.getByRole("button", { name, exact: true })).toBeVisible();
  await page.getByLabel("邮箱地址").fill("owner@example.test");
  await page.getByRole("button", { name: "发送验证码", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "输入邮箱验证码。" }),
  ).toBeVisible();
  await expect(page.getByLabel("邮箱验证码")).toBeFocused();
  await expect(page.getByLabel("邮箱地址")).toHaveCount(0);
  await page.getByLabel("邮箱验证码").fill("000000");
  await page.getByRole("button", { name: "验证并登录" }).click();
  await expect(
    page.getByText("验证码不正确或已过期，请重新获取。", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("邮箱验证码").fill("123456");
  await page.getByRole("button", { name: "验证并登录" }).click();
  await expect(page).toHaveURL(/\/?\?view=profile$/);
});

async function login(page: Page, email = "owner@example.test") {
  await page.goto("/login");
  await page.getByLabel("邮箱地址").fill(email);
  await page.getByLabel("密码", { exact: true }).fill("test-password-123");
  await page.getByRole("button", { name: "进入个人空间" }).click();
  await expect(page.getByRole("heading", { name: "我的应用。" })).toBeVisible();
}
test("完整邀请、成员登录、资料修改和权限撤销流程", async ({
  page,
  browser,
}) => {
  await login(page);
  await expect(page.getByRole("heading", { name: "LearnPath" })).toBeVisible();
  await page.screenshot({
    path: "test-results/account-center-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "成员与邀请", exact: true }).click();
  await page.getByRole("button", { name: "邀请新成员" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("受邀邮箱").fill("member@example.test");
  await dialog.getByLabel("LearnPath", { exact: true }).check();
  await dialog.getByRole("button", { name: "创建邀请链接" }).click();
  await expect(dialog.getByRole("status")).toContainText("邀请已创建");
  const invitation = await dialog.getByLabel("邀请链接").inputValue();
  await dialog.getByLabel("关闭弹窗").click();
  const context = await browser.newContext();
  const member = await context.newPage();
  await member.goto(invitation);
  await member.getByLabel("邮箱地址").fill("member@example.test");
  await member.getByLabel("密码", { exact: true }).fill("test-password-123");
  await member.getByRole("button", { name: "进入个人空间" }).click();
  await expect(
    member.getByRole("heading", { name: "新的空间，等你加入。" }),
  ).toBeVisible();
  await member.getByRole("button", { name: "接受邀请，进入空间" }).click();
  await expect(
    member.getByRole("heading", { name: "LearnPath" }),
  ).toBeVisible();
  await expect(
    member.getByRole("heading", { name: "海月的小汤屋" }),
  ).toHaveCount(0);
  await expect(
    member.getByRole("button", { name: "成员与邀请", exact: true }),
  ).toHaveCount(0);
  await member.getByRole("button", { name: "个人资料", exact: true }).click();
  await member.getByLabel("显示名称").fill("受邀朋友");
  await member.getByRole("button", { name: "保存个人资料" }).click();
  await expect(member.getByRole("status")).toContainText("已保存");
  await page.reload();
  const row = page.getByRole("row").filter({ hasText: "member@example.test" });
  await expect(row).toContainText("受邀朋友");
  await row.getByRole("button", { name: "管理" }).click();
  await page.getByRole("button", { name: "停用账号访问" }).click();
  await expect(
    page.getByRole("button", { name: "重新启用账号" }),
  ).toBeVisible();
  await member.reload();
  await expect(
    member.getByRole("heading", { name: "你的身份已验证。" }),
  ).toBeVisible();
  await context.close();
});
test("登录错误和手机布局", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/login");
  await page.screenshot({
    path: "test-results/login-mobile.png",
    caret: "initial",
    fullPage: true,
  });
  await page.getByLabel("邮箱地址").fill("owner@example.test");
  await page.getByLabel("密码", { exact: true }).fill("incorrect-password");
  await page.getByRole("button", { name: "进入个人空间" }).click();
  await expect(page.locator('p[role="alert"]')).toContainText(
    "邮箱或密码不正确",
  );
  await page.getByLabel("密码", { exact: true }).fill("test-password-123");
  await page.getByRole("button", { name: "进入个人空间" }).click();
  await expect(page.getByRole("heading", { name: "我的应用。" })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/account-center-mobile.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "登录与安全", exact: true }).click();
  await expect(page.getByRole("heading", { name: "登录设备" })).toBeVisible();
  await expect(page.getByText("当前设备", { exact: true })).toBeVisible();
});
test("应用搜索、窄屏导航和键盘关闭弹窗", async ({ page }) => {
  await login(page);
  await page.getByRole("searchbox").fill("missing");
  await expect(
    page.getByRole("heading", { name: "没有找到这个应用" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "清空搜索" }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  await page.getByRole("button", { name: "管理安全设置" }).click();
  await expect(page.getByRole("heading", { name: "登录设备" })).toBeVisible();
  await page.screenshot({ path: "test-results/security.png", fullPage: true });
  await page.goBack();
  await expect(page.getByRole("searchbox")).toBeVisible();
  await page.setViewportSize({ width: 320, height: 740 });
  for (const name of ["个人资料", "登录与安全", "成员与邀请", "应用管理"]) {
    await page.getByRole("navigation").getByRole("button", { name }).click();
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
  const connect = page.getByRole("button", { name: "连接新应用" });
  await connect.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(connect).toBeFocused();
});
test("未受邀用户登录后没有应用入口", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("邮箱地址").fill("outside@example.test");
  await page.getByLabel("密码", { exact: true }).fill("test-password-123");
  await page.getByRole("button", { name: "进入个人空间" }).click();
  await expect(
    page.getByRole("heading", { name: "你的身份已验证。" }),
  ).toBeVisible();
  const response = await page.request.get("/launch/learnpath", {
    maxRedirects: 0,
  });
  expect(response.status()).toBe(403);
});
test("授权页核验应用，批准后通过授权码返回应用", async ({ page }) => {
  await login(page);
  await page.goto("/oauth/consent?authorization_id=denied");
  await expect(
    page.getByRole("heading", { name: "这个应用尚未向你开放" }),
  ).toBeVisible();
  await page.route("http://127.0.0.1:5173/auth/callback**", (route) =>
    route.fulfill({ body: "Application callback received" }),
  );
  await page.goto("/oauth/consent?authorization_id=allowed");
  await expect(
    page.getByRole("heading", { name: "进入LearnPath" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "同意并继续" }).click();
  await expect(page).toHaveURL(
    /auth\/callback\?code=fixture-code&state=fixture-state/,
  );
});

test("博客授权展示账号与权限，切换账号保留请求，拒绝后返回博客", async ({
  page,
}) => {
  await page.route("http://127.0.0.1:3000/auth/sso/callback**", (route) =>
    route.fulfill({ body: "Blog callback received" }),
  );
  await page.goto("/oauth/consent?authorization_id=blog");
  await expect(page.getByRole("button", { name: "登录并继续" })).toBeVisible();
  await page.screenshot({
    path: "test-results/app-login.png",
    caret: "initial",
    fullPage: true,
  });
  await page.getByRole("button", { name: "GitHub" }).click();
  await expect(
    page.getByRole("heading", { name: "进入海月的小汤屋" }),
  ).toBeVisible();
  await expect(page.getByText("owner@example.test")).toBeVisible();
  await expect(page.getByText("127.0.0.1:3000")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveText([
    "用唯一账号标识确认你的身份",
    "读取邮箱地址和验证状态",
    "读取昵称、头像等个人资料",
  ]);
  await page.screenshot({
    path: "test-results/consent.png",
    caret: "initial",
    fullPage: true,
  });
  await page.setViewportSize({ width: 320, height: 740 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.screenshot({
    path: "test-results/consent-mobile.png",
    caret: "initial",
    fullPage: true,
  });
  await page.getByRole("button", { name: "换个账号登录" }).click();
  await expect(page.getByRole("button", { name: "登录并继续" })).toBeVisible();
  await page.getByRole("button", { name: "Google" }).click();
  await expect(page).toHaveURL(/oauth\/consent\?authorization_id=blog$/);
  await page.getByRole("button", { name: "暂不授权" }).click();
  await expect(page).toHaveURL(
    /auth\/sso\/callback\?error=access_denied&state=fixture-state/,
  );
});

test("解绑指定账号，撤销博客授权后仍保留应用角色，可再次授权", async ({
  page,
}) => {
  await page.route("http://127.0.0.1:3000/auth/sso/callback**", (route) =>
    route.fulfill({ body: "Blog callback received" }),
  );
  await page.goto("/oauth/consent?authorization_id=blog");
  await page.getByRole("button", { name: "GitLab", exact: true }).click();
  const approve = async () => {
    await page.getByRole("button", { name: "同意并继续" }).click();
    await expect(page).toHaveURL(/sso\/callback\?code=fixture-code/);
    await page.goto("/?view=security");
  };
  await approve();
  const apps = page.getByRole("region", { name: "已授权应用" });
  const revoke = apps.getByRole("button", { name: "撤销授权 海月的小汤屋" });
  const unlink = page.getByRole("button", { name: /解绑 GitLab/ });
  const dialog = page.getByRole("dialog");
  await expect(unlink).toBeEnabled();
  await expect(apps).toContainText("读取邮箱地址和验证状态");
  await expect(apps).toContainText("127.0.0.1:3000");
  await page.screenshot({
    path: "test-results/security-grants.png",
    caret: "initial",
    fullPage: true,
  });
  await page.setViewportSize({ width: 320, height: 740 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await unlink.click();
  await expect(dialog).toContainText("gitlab@example.test");
  await dialog.getByRole("button", { name: "取消" }).click();
  await expect(unlink).toBeFocused();
  await unlink.click();
  await dialog.getByRole("button", { name: "确认解绑" }).click();
  await expect(page.getByRole("button", { name: /绑定 GitLab/ })).toBeVisible();
  await page.reload();
  await expect(unlink).toHaveCount(0);
  await revoke.click();
  await page.keyboard.press("Escape");
  await expect(revoke).toBeFocused();
  await revoke.click();
  await dialog.getByRole("button", { name: "确认撤销" }).click();
  await expect(revoke).toHaveCount(0);
  await page.reload();
  await expect(revoke).toHaveCount(0);
  await page.getByRole("button", { name: "我的应用", exact: true }).click();
  await expect(
    page.getByRole("article").filter({ hasText: "海月的小汤屋" }),
  ).toContainText("应用管理员");
  await page.goto("/oauth/consent?authorization_id=blog");
  await approve();
  await expect(revoke).toBeVisible();
});

test("主邮箱需新旧地址分别确认，更换后保留账号和第三方绑定", async ({
  page,
}) => {
  await login(page, "before@example.test");
  await page.goto("/?view=profile");
  const id = await page.locator(".user-id").innerText();
  await page.getByRole("button", { name: "更换主邮箱" }).click();
  await page.getByRole("button", { name: /绑定 GitHub/ }).click();
  await expect(page.getByRole("status")).toHaveText("已绑定 GitHub。");
  await page.goto("/auth/callback?change=email&error=expired&next=/login");
  await expect(page.getByText(/请核对当前主邮箱/)).toBeVisible();
  await page.screenshot({
    path: "test-results/security-email.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "更换主邮箱" }).click();
  const dialog = page.getByRole("dialog");
  const input = dialog.getByLabel("新主邮箱");
  const submit = dialog.getByRole("button", { name: "发送确认邮件" });
  await input.fill("BEFORE@example.test");
  await submit.click();
  await expect(dialog.getByRole("alert")).toContainText("不同的地址");
  await input.fill("owner@example.test");
  await submit.click();
  await expect(dialog.getByRole("alert")).toContainText("该邮箱不可用");
  await page.setViewportSize({ width: 320, height: 720 });
  await input.fill("Next@example.test");
  await expect(dialog.getByRole("alert")).toHaveCount(0);
  await page.screenshot({ path: "test-results/change-email.png" });
  await expect
    .poll(() => dialog.evaluate((el) => el.scrollWidth <= el.clientWidth))
    .toBe(true);
  await submit.click();
  const progress = page.getByText("待确认 · next@example.test");
  await expect(progress).toBeVisible();
  await expect(page.getByText(/请核对当前主邮箱/)).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBe(true);
  await page.getByRole("button", { name: "修改或重发" }).click();
  await expect(input).toHaveValue("next@example.test");
  await dialog.getByRole("button", { name: "重新发送确认邮件" }).click();
  await expect(dialog).toHaveCount(0);
  for (const side of ["new", "new"]) {
    await page.goto("http://127.0.0.1:55432/confirm/" + side);
    await expect(page).toHaveURL(/view=security$/);
    await expect(progress).toBeVisible();
    await expect(page.locator(".provider-row").first()).toContainText(
      "before@example.test",
    );
  }
  await page.goto("http://127.0.0.1:55432/confirm/current");
  await expect(page).toHaveURL(/view=security$/);
  await expect(progress).toHaveCount(0);
  await expect(page.locator(".provider-row").first()).toContainText(
    "next@example.test",
  );
  await expect(page.getByRole("button", { name: /解绑 GitHub/ })).toBeVisible();
  await page.goto("/?view=profile");
  await expect(page.locator(".user-id")).toHaveText(id);
  await expect(
    page.getByText("next@example.test", { exact: true }).first(),
  ).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole("button", { name: "退出登录" }).click();
  await page.getByLabel("主邮箱地址").fill("before@example.test");
  await page.getByLabel("密码", { exact: true }).fill("test-password-123");
  await page.getByRole("button", { name: "进入个人空间" }).click();
  await expect(page.locator('p[role="alert"]')).toContainText(
    "邮箱或密码不正确",
  );
  await page.getByRole("button", { name: "使用邮箱验证码登录" }).click();
  await page.getByLabel("主邮箱地址").fill("next@example.test");
  await page.getByRole("button", { name: "发送验证码", exact: true }).click();
  await page.getByLabel("邮箱验证码").fill("123456");
  await page.getByRole("button", { name: "验证并登录" }).click();
  await expect(page.getByRole("heading", { name: "我的应用。" })).toBeVisible();
  await page.goto("/?view=profile");
  await expect(page.locator(".user-id")).toHaveText(id);
});
