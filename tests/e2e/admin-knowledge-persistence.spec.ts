import {test,expect} from "@playwright/test";
const websiteId=process.env.YOTION_TEST_WEBSITE_ID;
const storageState=process.env.YOTION_ADMIN_STORAGE_STATE;
test("dedicated website persists knowledge draft, approval and deletion",async({browser})=>{
 test.skip(!websiteId||!storageState||process.env.YOTION_TEST_ALLOW_WRITES!=="true","Requires dedicated test website, admin session and explicit write opt-in");
 const context=await browser.newContext({storageState,baseURL:"https://yotion.co.uk"});
 const question="Automated knowledge test "+Date.now();
 try{
 const page=await context.newPage();
 await page.goto("/admin/websites/"+encodeURIComponent(websiteId!)+"/knowledge");
 const entry=page.locator("#list button").filter({hasText:question});
 const persist=async()=>{await page.locator("#persist button[type=submit]").click();await expect(page).toHaveURL(/save=saved/);};
 await page.locator("#new").click();
 await page.locator("#topic").fill("Test");
 await page.locator("#question").fill(question);
 await page.locator("#answer").fill("Contact the instructor.");
 await page.locator("#save-entry").click();
 await persist();
 await entry.click();
 await expect(page.locator("#approved")).not.toBeChecked();
 await page.locator("#approved").check();
 await page.locator("#save-entry").click();
 await persist();
 await entry.click();
 await expect(page.locator("#approved")).toBeChecked();
 page.once("dialog",d=>d.accept());
 await page.locator("#delete-entry").click();
 await persist();
 await expect(entry).toHaveCount(0);
 }finally{await context.close()}
});
