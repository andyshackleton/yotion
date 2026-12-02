import {test,expect} from "@playwright/test";
const websiteId=process.env.YOTION_TEST_WEBSITE_ID;
const storageState=process.env.YOTION_ADMIN_STORAGE_STATE;
test("knowledge editor adds, filters and removes unsaved entries",async({browser})=>{
 test.skip(!websiteId||!storageState,"Requires dedicated test website and admin session");
 const context=await browser.newContext({storageState,baseURL:"https://yotion.co.uk"});
 try{
 const page=await context.newPage();
 await page.goto("/admin/websites/"+encodeURIComponent(websiteId!)+"/knowledge");
 await expect(page.locator("#list")).toBeVisible();
 const question="Temporary knowledge test "+Date.now();
 await page.locator("#new").click();
 await page.locator("#topic").fill("Test");
 await page.locator("#question").fill(question);
 await page.locator("#answer").fill("Contact the instructor.");
 await page.locator("#approved").check();
 await page.locator("#save-entry").click();
 const entry=page.locator("#list button").filter({hasText:question});
 await expect(entry).toHaveCount(1);
 await page.locator("#status").selectOption("draft");
 await expect(entry).toHaveCount(0);
 await page.locator("#status").selectOption("all");
 await entry.click();
 page.once("dialog",d=>d.accept());
 await page.locator("#delete-entry").click();
 await expect(entry).toHaveCount(0);
 }finally{await context.close()}
});
