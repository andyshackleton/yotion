import {test,expect} from "@playwright/test";
import {applyWeeklyAvailability} from "../../src/lib/yotion-weekly-availability";

test("weekly picker supports multiple periods, flexible, validation and reset",async({page})=>{
 await page.setContent(applyWeeklyAvailability('<html><head></head><body><form><div class="two"><div>Experience</div><div><label for="time">Preferred time</label><select id="time"><option>Flexible</option></select></div></div></form></body></html>'));
 const root=page.locator("[data-weekly-availability]");
 await expect(root.locator("[data-wa-day]")).toHaveCount(7);
 await root.getByRole("button",{name:"Monday",exact:true}).click();
 expect(await page.locator("form").evaluate((form:HTMLFormElement)=>form.checkValidity())).toBe(false);
 const monday=root.locator('[data-wa-row="0"]');
 await monday.getByRole("button",{name:/Morning/}).click();
 await monday.getByRole("button",{name:/Afternoon/}).click();
 await expect(root.locator("#time")).toHaveValue("Monday: Morning, Afternoon");
 await monday.getByRole("button",{name:/Flexible/}).click();
 await expect(root.locator("#time")).toHaveValue("Monday: Flexible");
 await monday.getByRole("button",{name:/Evening/}).click();
 await expect(root.locator("#time")).toHaveValue("Monday: Evening");
 await root.getByRole("button",{name:"Wednesday",exact:true}).click();
 await root.locator('[data-wa-row="2"]').getByRole("button",{name:/Morning/}).click();
 await expect(root.locator("#time")).toHaveValue("Monday: Evening; Wednesday: Morning");
 await root.getByRole("button",{name:"Clear selection"}).click();
 await expect(root.locator("#time")).toHaveValue("");
 await expect(monday).toBeHidden();
 await root.getByRole("button",{name:"Monday",exact:true}).click();
 await monday.getByRole("button",{name:/Morning/}).click();
 await page.locator("form").evaluate((form:HTMLFormElement)=>form.reset());
 await expect(monday).toBeHidden();
 await expect(root.locator("#time")).toHaveValue("");
});
