import {test,expect} from "@playwright/test";
const SAMPLE="https://sample.yotion.co.uk/";
test("shared example has approved content and real enquiry form",async({page})=>{
 await page.goto(SAMPLE);
 await expect(page.locator("#lessons h2")).toHaveText("Simple lessons. Clear prices.");
 await expect(page.locator("#lessons .outcome")).toHaveCount(3);
 await expect(page.locator("#instructor .instructor-portrait")).toBeVisible();
 await expect(page.locator("#instructor .journey-stage")).toHaveCount(3);
 await expect(page.locator("#stories .stories-heading")).toBeVisible();
 await expect(page.locator("#stories .stories-grid")).toBeVisible();
 await expect(page.locator("#questions")).toBeVisible();
 await expect(page.locator("#enquire form")).toBeVisible();
 await expect(page.locator(".site-footer")).toContainText("Contact us");
});
test("shared example assistant answers and preserves conversation",async({page})=>{
 await page.goto(SAMPLE);
 const launcher=page.locator(".chat-launcher");await expect(launcher).toHaveCount(1);await launcher.click();
 const dialog=page.getByRole("dialog"),log=dialog.getByRole("log");
 await expect(dialog).toBeVisible();
 const question="Where do you teach?";
 await dialog.getByRole("textbox",{name:"Your question"}).fill(question);
 await dialog.getByRole("button",{name:"Send question"}).click();
 await expect(log.locator(".chat-message.user").last()).toHaveText(question);
 await expect(log.locator(".chat-message.bot")).toHaveCount(2);
 await dialog.getByRole("button",{name:"Close assistant"}).click();
 await expect(dialog).not.toBeVisible();await launcher.click();
 await expect(log.locator(".chat-message.user").last()).toHaveText(question);
});
test("mobile menu reveals all links rather than only Contact Us",async({page,isMobile})=>{
 test.skip(!isMobile,"Mobile-only");
 await page.goto(SAMPLE);
 const nav=page.getByRole("navigation",{name:"Driving school"});
 const toggle=page.locator(".site-menu-toggle");
 await expect(toggle).toBeVisible();await expect(nav).toBeHidden();
 const before=await toggle.boundingBox();await toggle.click();await expect(nav).toBeVisible();
 for(const name of ["Lessons & prices","Your instructor","Learner stories","FAQs","Contact Us"])
  await expect(nav.getByRole("link",{name,exact:true})).toBeVisible();
 const after=await toggle.boundingBox();
 expect(before).not.toBeNull();expect(after).not.toBeNull();
 expect(Math.abs((before?.x||0)-(after?.x||0))).toBeLessThan(5);
 await toggle.click();
 await expect(nav).toBeHidden();
});
test("shared website keeps the complete structure in desktop and mobile layouts",async({page})=>{
 await page.goto(SAMPLE);
 // On mobile this navigation is intentionally hidden until the menu is expanded.
 // A role locator omits hidden elements, so verify DOM presence separately.
 await expect(page.locator("nav.school-navigation[aria-label='Driving school']")).toHaveCount(1);
 for(const id of ["#lessons","#instructor","#questions","#enquire form",".site-footer"])
  await expect(page.locator(id)).toBeVisible();
});
test("authenticated preview uses shared sections",async({browser})=>{
 const id=process.env.YOTION_TEST_WEBSITE_ID;
 test.skip(!id||!process.env.YOTION_ADMIN_STORAGE_STATE,"No admin browser state in CI");
 const context=await browser.newContext({storageState:process.env.YOTION_ADMIN_STORAGE_STATE});
 try{const page=await context.newPage();
  await page.goto("https://yotion.co.uk/admin/websites/"+encodeURIComponent(id||"")+"/preview-v2");
  await expect(page.getByRole("navigation",{name:"Driving school"})).toHaveCount(1);
  for(const selector of ["#lessons","#instructor","#enquire form",".site-footer"])
   await expect(page.locator(selector)).toBeVisible();
 }finally{await context.close()}
});
