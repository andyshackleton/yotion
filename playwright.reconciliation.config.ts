import {defineConfig} from "@playwright/test";
export default defineConfig({testDir:"./tests",testMatch:"customer-reconciliation.spec.ts",reporter:"list",workers:1});
