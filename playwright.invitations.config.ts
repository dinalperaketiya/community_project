import {defineConfig} from "@playwright/test";
import base from "./playwright.config";
export default defineConfig(base,{testDir:"./tests/invitations",workers:1,fullyParallel:false,outputDir:"test-results/invitations",reporter:[["list"],["html",{open:"never",outputFolder:"playwright-report/invitations"}]]});
