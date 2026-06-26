import {
	App,
	ItemView,
	Modal,
	Notice,
	Plugin,
	PluginSettingTab,
	Setting,
	TFile,
	WorkspaceLeaf,
	normalizePath
} from "obsidian";

const VIEW_TYPE_MUSEUM_HOME = "museum-desk-home-view";
const VIEW_TYPE_HEALTH_DASHBOARD = "museum-desk-health-view";
const DASHBOARD_TITLE = "首页仪表盘";
const HEALTH_DASHBOARD_TITLE = "健康追踪";

type ModuleKey =
	| "english"
	| "knowledge"
	| "capture"
	| "writing"
	| "tasks"
	| "mood"
	| "health";

interface MuseumDeskSettings {
	accentColor: string;
	borderColor: string;
	cardOpacity: number;
	blurStrength: number;
	textureStrength: number;
	overlayStrength: number;
	heroImage: string;
	studyImage: string;
	focusImage: string;
	cardImages: Record<string, string>;
	heroTitle: string;
	studyTitle: string;
	focusTitle: string;
	writingGoal: number;
	writingCurrent: number;
	autoOpenHome: boolean;
	installDate: string;
	focusSecondsByDate: Record<string, number>;
	habitNames: string[];
	habitLogs: Record<string, string[]>;
	checkinLogs: Record<string, string[]>;
	productionLogs: Record<string, Record<string, number>>;
	dailyWords: Record<string, string[]>;
	modules: Record<ModuleKey, boolean>;
}

interface MuseumPalette {
	accent: string;
	accentStrong: string;
	accentSoft: string;
	chart: string;
	chartSoft: string;
	border: string;
	borderSubtle: string;
	borderStrong: string;
	surfaceSoft: string;
	surfaceStrong: string;
	shell: string;
	shellElevated: string;
	shellRail: string;
	shellCard: string;
	panel: string;
	panelStrong: string;
	text: string;
	muted: string;
	faint: string;
	heading: string;
	number: string;
	progressFrom: string;
	progressTo: string;
	textAccentHover: string;
	linkUnresolved: string;
}

interface TaskHit {
	file: TFile;
	line: number;
	text: string;
	done: boolean;
}

interface TodayTaskStats {
	total: number;
	open: number;
	tasks: TaskHit[];
}

type HeroMode = "day" | "week" | "month" | "year";
type HealthRange = "today" | "week" | "month";

interface FoodEntry {
	time: string;
	food: string;
	calories: number;
}

interface ExerciseEntry {
	type: string;
	minutes: number;
	note: string;
}

interface HealthDayData {
	date: string;
	sleepHours: number;
	calories: number;
	exerciseMinutes: number;
	periodStart: string;
	periodDuration: number;
	periodPhase: string;
	food: FoodEntry[];
	exercise: ExerciseEntry[];
	moodReason: string;
	periodSymptoms: string;
	moodEmoji: string;
}

interface PeriodRecord {
	start: string;
	duration: number;
	end: string;
}

interface PeriodState {
	phase: string;
	start: string;
	end: string;
	nextStart: string;
	progress: number;
	offsetFromEnd: number;
}

const DEFAULT_SETTINGS: MuseumDeskSettings = {
	accentColor: "#d4c19a",
	borderColor: "rgba(212, 193, 154, 0.2)",
	cardOpacity: 0.78,
	blurStrength: 18,
	textureStrength: 0.2,
	overlayStrength: 0.46,
	heroImage: "",
	studyImage: "",
	focusImage: "",
	cardImages: {},
	heroTitle: "深度思考，刻意练习",
	studyTitle: "坚持记录，持续成长",
	focusTitle: "今日专注时长",
	writingGoal: 12000,
	writingCurrent: 4456,
	autoOpenHome: true,
	installDate: "",
	focusSecondsByDate: {},
	habitNames: ["早睡 22:30 前", "每日运动", "冥想 10 分钟", "多喝水 8 杯", "阅读 30 分钟"],
	habitLogs: {},
	checkinLogs: {
		study: [],
		work: [],
		reading: [],
		exercise: []
	},
	productionLogs: {
		study: {},
		work: {}
	},
	dailyWords: {},
	modules: {
		english: true,
		knowledge: true,
		capture: true,
		writing: true,
		tasks: true,
		mood: true,
		health: true
	}
};

export default class MuseumDeskPlugin extends Plugin {
	settings: MuseumDeskSettings = DEFAULT_SETTINGS;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.applySettings();

		this.registerView(
			VIEW_TYPE_MUSEUM_HOME,
			(leaf) => new MuseumDeskHomeView(leaf, this)
		);
		this.registerView(
			VIEW_TYPE_HEALTH_DASHBOARD,
			(leaf) => new MuseumDeskHealthView(leaf, this)
		);

		this.addRibbonIcon("layout-dashboard", DASHBOARD_TITLE, () => {
			void this.activateHomeView();
		});

		this.addCommand({
			id: "open-museum-desk-home",
			name: "Open Museum Desk Home",
			callback: () => {
				void this.activateHomeView();
			}
		});
		this.addCommand({
			id: "open-museum-desk-health",
			name: "Open Museum Desk Health Dashboard",
			callback: () => {
				void this.activateHealthView();
			}
		});

		this.addSettingTab(new MuseumDeskSettingTab(this.app, this));

		this.registerEvent(
			this.app.workspace.on("css-change", () => this.applySettings())
		);

		this.app.workspace.onLayoutReady(() => {
			if (this.settings.autoOpenHome) {
				void this.activateHomeView();
				window.setTimeout(() => void this.activateHomeView(), 350);
			}
		});
	}

	onunload(): void {
		document.body.classList.remove("museum-desk-enabled");
		document.body.style.removeProperty("--museum-hero-image");
		document.body.style.removeProperty("--museum-study-image");
		document.body.style.removeProperty("--museum-focus-image");
	}

	async loadSettings(): Promise<void> {
		const loaded = (await this.loadData()) as Partial<MuseumDeskSettings> | null;
		this.settings = {
			...DEFAULT_SETTINGS,
			...(loaded ?? {}),
			focusSecondsByDate: loaded?.focusSecondsByDate ?? {},
			habitNames: loaded?.habitNames?.length ? loaded.habitNames : DEFAULT_SETTINGS.habitNames,
			habitLogs: loaded?.habitLogs ?? {},
			checkinLogs: {
				...DEFAULT_SETTINGS.checkinLogs,
				...(loaded?.checkinLogs ?? {}),
				work: loaded?.checkinLogs?.work ?? loaded?.checkinLogs?.writing ?? []
			},
			productionLogs: {
				...DEFAULT_SETTINGS.productionLogs,
				...(loaded?.productionLogs ?? {})
			},
				dailyWords: loaded?.dailyWords ?? {},
				cardImages: loaded?.cardImages ?? {},
				modules: {
				...DEFAULT_SETTINGS.modules,
				...(loaded?.modules ?? {})
			}
		};
		if (!this.settings.installDate) {
			this.settings.installDate = this.todayKey();
			await this.saveData(this.settings);
		}
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
		this.applySettings();
		this.app.workspace.getLeavesOfType(VIEW_TYPE_MUSEUM_HOME).forEach((leaf) => {
			const view = leaf.view;
			if (view instanceof MuseumDeskHomeView) {
				void view.render();
			}
		});
		this.app.workspace.getLeavesOfType(VIEW_TYPE_HEALTH_DASHBOARD).forEach((leaf) => {
			const view = leaf.view;
			if (view instanceof MuseumDeskHealthView) {
				void view.render();
			}
		});
	}

	applySettings(): void {
		const root = document.body;
		const palette = this.buildPalette(this.settings.accentColor);
		root.classList.add("museum-desk-enabled");
		root.style.setProperty("--museum-accent", palette.accent);
		root.style.setProperty("--museum-accent-strong", palette.accentStrong);
		root.style.setProperty("--museum-accent-soft", palette.accentSoft);
		root.style.setProperty("--museum-chart", palette.chart);
		root.style.setProperty("--museum-chart-soft", palette.chartSoft);
		root.style.setProperty("--museum-border", palette.border);
		root.style.setProperty("--museum-border-subtle", palette.borderSubtle);
		root.style.setProperty("--museum-border-strong", palette.borderStrong);
		root.style.setProperty("--museum-surface-soft", palette.surfaceSoft);
		root.style.setProperty("--museum-surface-strong", palette.surfaceStrong);
		root.style.setProperty("--museum-shell", palette.shell);
		root.style.setProperty("--museum-shell-elevated", palette.shellElevated);
		root.style.setProperty("--museum-shell-rail", palette.shellRail);
		root.style.setProperty("--museum-shell-card", palette.shellCard);
		root.style.setProperty("--museum-panel", palette.panel);
		root.style.setProperty("--museum-panel-strong", palette.panelStrong);
		root.style.setProperty("--museum-text", palette.text);
		root.style.setProperty("--museum-muted", palette.muted);
		root.style.setProperty("--museum-faint", palette.faint);
		root.style.setProperty("--museum-heading", palette.heading);
		root.style.setProperty("--museum-number", palette.number);
		root.style.setProperty("--museum-progress-from", palette.progressFrom);
		root.style.setProperty("--museum-progress-to", palette.progressTo);
		root.style.setProperty("--text-accent-hover", palette.textAccentHover);
		root.style.setProperty("--link-color-hover", palette.textAccentHover);
		root.style.setProperty("--link-unresolved-color", palette.linkUnresolved);
		root.style.setProperty("--background-primary", palette.shell);
		root.style.setProperty("--background-primary-alt", this.hslToHex(this.rgbToHsl(...Object.values(this.hexToRgb(palette.shell)) as [number, number, number]).h, 14, 7));
		root.style.setProperty("--background-secondary", palette.shellElevated);
		root.style.setProperty("--background-secondary-alt", this.hslToHex(this.rgbToHsl(...Object.values(this.hexToRgb(palette.shellElevated)) as [number, number, number]).h, 14, 12));
		root.style.setProperty("--background-modifier-border", palette.border);
		root.style.setProperty("--background-modifier-border-hover", palette.borderStrong);
		root.style.setProperty("--nav-item-background-active", palette.surfaceStrong);
		root.style.setProperty("--hr-color", palette.borderSubtle);
		root.style.setProperty("--blockquote-border-color", palette.borderStrong);
		root.style.setProperty("--code-normal", palette.heading);
		root.style.setProperty("--museum-card-opacity", `${this.settings.cardOpacity}`);
		root.style.setProperty("--museum-blur-strength", `${this.settings.blurStrength}px`);
		root.style.setProperty("--museum-texture-strength", `${this.settings.textureStrength}`);
		root.style.setProperty("--museum-overlay-strength", `${this.settings.overlayStrength}`);
		this.setImageVar("--museum-hero-image", this.settings.heroImage);
		this.setImageVar("--museum-study-image", this.settings.studyImage);
		this.setImageVar("--museum-focus-image", this.settings.focusImage);
	}

	buildPalette(color: string): MuseumPalette {
		const base = this.normalizeHex(color || DEFAULT_SETTINGS.accentColor);
		const { r, g, b } = this.hexToRgb(base);
		const hsl = this.rgbToHsl(r, g, b);
		const accent = this.hslToHex(hsl.h, Math.min(72, Math.max(32, hsl.s)), Math.max(68, Math.min(82, hsl.l)));
		const accentStrong = this.hslToHex(hsl.h, Math.min(84, hsl.s + 10), Math.max(78, Math.min(88, hsl.l + 8)));
		const chart = this.hslToHex((hsl.h + 6) % 360, Math.min(78, Math.max(36, hsl.s + 4)), Math.max(52, Math.min(66, hsl.l - 10)));
		const linkUnresolved = this.hslToHex((hsl.h + 10) % 360, Math.max(26, hsl.s - 10), Math.max(58, Math.min(68, hsl.l - 6)));
		const shell = this.hslToHex(hsl.h, 18, 8);
		const shellElevated = this.hslToHex(hsl.h, 16, 10);
		const shellRail = this.hslToHex(hsl.h, 14, 9);
		const shellCard = this.rgbaString(this.hexToRgb(this.hslToHex(hsl.h, 16, 13)), 0.9);
		const text = this.hslToHex(hsl.h, 26, 90);
		const muted = this.hslToHex(hsl.h, 18, 73);
		const faint = this.hslToHex(hsl.h, 12, 56);
		const heading = this.hslToHex(hsl.h, Math.min(76, hsl.s + 6), 82);
		const number = this.hslToHex(hsl.h, Math.min(82, hsl.s + 8), 78);
		return {
			accent,
			accentStrong,
			accentSoft: this.rgbaString(this.hexToRgb(accent), 0.14),
			chart,
			chartSoft: this.rgbaString(this.hexToRgb(chart), 0.34),
			border: this.rgbaString(this.hexToRgb(accent), 0.2),
			borderSubtle: this.rgbaString(this.hexToRgb(accent), 0.09),
			borderStrong: this.rgbaString(this.hexToRgb(accentStrong), 0.34),
			surfaceSoft: this.rgbaString(this.hexToRgb(accent), 0.09),
			surfaceStrong: this.rgbaString(this.hexToRgb(accent), 0.16),
			shell,
			shellElevated,
			shellRail,
			shellCard,
			panel: this.rgbaString(this.hexToRgb(shell), this.settings.cardOpacity),
			panelStrong: this.rgbaString(this.hexToRgb(shellElevated), 0.92),
			text,
			muted,
			faint,
			heading,
			number,
			progressFrom: this.hslToHex(hsl.h, Math.min(78, hsl.s + 6), 88),
			progressTo: this.hslToHex((hsl.h + 8) % 360, Math.min(74, hsl.s + 2), 66),
			textAccentHover: this.hslToHex(hsl.h, Math.min(88, hsl.s + 6), 92),
			linkUnresolved
		};
	}

	normalizeHex(color: string): string {
		const hex = color.trim().replace(/^#/, "");
		if (/^[0-9a-fA-F]{3}$/.test(hex)) {
			return `#${hex.split("").map((char) => `${char}${char}`).join("")}`.toLowerCase();
		}
		if (/^[0-9a-fA-F]{6}$/.test(hex)) {
			return `#${hex}`.toLowerCase();
		}
		return DEFAULT_SETTINGS.accentColor;
	}

	hexToRgb(color: string): { r: number; g: number; b: number } {
		const hex = this.normalizeHex(color).slice(1);
		return {
			r: Number.parseInt(hex.slice(0, 2), 16),
			g: Number.parseInt(hex.slice(2, 4), 16),
			b: Number.parseInt(hex.slice(4, 6), 16)
		};
	}

	rgbaString(rgb: { r: number; g: number; b: number }, alpha: number): string {
		return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
	}

	rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
		const red = r / 255;
		const green = g / 255;
		const blue = b / 255;
		const max = Math.max(red, green, blue);
		const min = Math.min(red, green, blue);
		const l = (max + min) / 2;
		if (max === min) return { h: 38, s: 28, l: l * 100 };
		const delta = max - min;
		const s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
		let h = 0;
		switch (max) {
			case red:
				h = (green - blue) / delta + (green < blue ? 6 : 0);
				break;
			case green:
				h = (blue - red) / delta + 2;
				break;
			default:
				h = (red - green) / delta + 4;
		}
		return { h: Math.round(h * 60), s: Math.round(s * 100), l: Math.round(l * 100) };
	}

	hslToHex(h: number, s: number, l: number): string {
		const hue = ((h % 360) + 360) % 360;
		const sat = Math.max(0, Math.min(100, s)) / 100;
		const light = Math.max(0, Math.min(100, l)) / 100;
		const chroma = (1 - Math.abs(2 * light - 1)) * sat;
		const segment = hue / 60;
		const x = chroma * (1 - Math.abs((segment % 2) - 1));
		let red = 0;
		let green = 0;
		let blue = 0;
		if (segment >= 0 && segment < 1) [red, green, blue] = [chroma, x, 0];
		else if (segment < 2) [red, green, blue] = [x, chroma, 0];
		else if (segment < 3) [red, green, blue] = [0, chroma, x];
		else if (segment < 4) [red, green, blue] = [0, x, chroma];
		else if (segment < 5) [red, green, blue] = [x, 0, chroma];
		else [red, green, blue] = [chroma, 0, x];
		const match = light - chroma / 2;
		const toHex = (value: number) => Math.round((value + match) * 255).toString(16).padStart(2, "0");
		return `#${toHex(red)}${toHex(green)}${toHex(blue)}`;
	}

	setImageVar(cssVarName: string, imagePath: string): void {
		const resolved = this.resolveImage(imagePath);
		if (resolved) {
			document.body.style.setProperty(cssVarName, `url("${resolved}")`);
		} else {
			document.body.style.removeProperty(cssVarName);
		}
	}

	resolveImage(imagePath: string): string {
		const trimmed = imagePath.trim();
		if (!trimmed) return "";
		if (
			trimmed.startsWith("http://") ||
			trimmed.startsWith("https://") ||
			trimmed.startsWith("app://") ||
			trimmed.startsWith("data:") ||
			trimmed.startsWith("file://")
		) {
			return trimmed;
		}
		const file = this.app.vault.getAbstractFileByPath(normalizePath(trimmed));
		return file instanceof TFile
			? this.app.vault.adapter.getResourcePath(file.path)
			: trimmed;
	}

	async activateHomeView(): Promise<void> {
		let leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_MUSEUM_HOME)[0];
		if (!leaf) {
			const target = this.app.workspace.getMostRecentLeaf();
			if (!target) return;
			leaf = target;
			await leaf.setViewState({ type: VIEW_TYPE_MUSEUM_HOME, active: true });
		}
		await this.app.workspace.revealLeaf(leaf);
	}

	async activateHealthView(): Promise<void> {
		let leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_HEALTH_DASHBOARD)[0];
		if (!leaf) {
			leaf = this.app.workspace.getLeaf("split", "vertical");
			await leaf.setViewState({ type: VIEW_TYPE_HEALTH_DASHBOARD, active: true });
		}
		await this.app.workspace.revealLeaf(leaf);
	}

	async openPath(path: string, sourcePath = ""): Promise<void> {
		const normalized = path.replace(/^\[\[/, "").replace(/\]\]$/, "").split("|")[0].trim();
		await this.ensureNote(normalized);
		await this.app.workspace.openLinkText(normalized, sourcePath, true);
	}

	async openFolder(path: string): Promise<void> {
		const folderPath = normalizePath(path);
		if (!this.app.vault.getAbstractFileByPath(folderPath)) {
			await this.app.vault.createFolder(folderPath);
		}
		const leaf = this.app.workspace.getLeaf(true);
		const files = this.app.vault
			.getMarkdownFiles()
			.filter((file) => file.path.startsWith(`${folderPath}/`))
			.sort((a, b) => b.stat.mtime - a.stat.mtime);
		if (files[0]) {
			await leaf.openFile(files[0]);
		} else {
			const note = await this.ensureNote(`${folderPath}/${folderPath.split("/").pop()}主页`);
			await leaf.openFile(note);
		}
		new Notice(`已打开 ${folderPath}`);
	}

	async ensureNote(path: string): Promise<TFile> {
		const normalized = normalizePath(path.endsWith(".md") ? path : `${path}.md`);
		const existing = this.app.vault.getAbstractFileByPath(normalized);
		if (existing instanceof TFile) return existing;

		const folder = normalized.split("/").slice(0, -1).join("/");
		if (folder && !this.app.vault.getAbstractFileByPath(folder)) {
			await this.app.vault.createFolder(folder);
		}
		return this.app.vault.create(normalized, `# ${normalized.split("/").pop()?.replace(/\.md$/, "")}\n\n`);
	}

	async appendToNote(path: string, text: string): Promise<void> {
		const file = await this.ensureNote(path);
		await this.app.vault.append(file, text);
	}

	todayKey(date = new Date()): string {
		const year = date.getFullYear();
		const month = `${date.getMonth() + 1}`.padStart(2, "0");
		const day = `${date.getDate()}`.padStart(2, "0");
		return `${year}-${month}-${day}`;
	}

	daysSinceInstall(): number {
		const start = new Date(`${this.settings.installDate || this.todayKey()}T00:00:00`);
		const today = new Date(`${this.todayKey()}T00:00:00`);
		const diff = today.getTime() - start.getTime();
		return Math.max(0, Math.floor(diff / 86_400_000));
	}

	async addFocusSeconds(seconds: number): Promise<void> {
		const key = this.todayKey();
		this.settings.focusSecondsByDate[key] = (this.settings.focusSecondsByDate[key] ?? 0) + seconds;
		await this.saveData(this.settings);
		await this.writeDataBackup(
			"focus-log.md",
			`- ${new Date().toISOString()} +${seconds}s total=${this.settings.focusSecondsByDate[key]}s\n`
		);
	}

	async toggleHabit(habit: string, checked: boolean): Promise<void> {
		const key = this.todayKey();
		const entries = new Set(this.settings.habitLogs[habit] ?? []);
		if (checked) {
			entries.add(key);
		} else {
			entries.delete(key);
		}
		this.settings.habitLogs[habit] = [...entries].sort();
		await this.saveData(this.settings);
		await this.writeDataBackup(
			"health-habits.md",
			`- ${new Date().toISOString()} ${checked ? "done" : "undone"} ${habit}\n`
		);
	}

	async setHabitNames(names: string[]): Promise<void> {
		this.settings.habitNames = names.filter((name) => name.trim()).map((name) => name.trim());
		await this.saveSettings();
		await this.writeDataBackup("health-habits.md", `- ${new Date().toISOString()} habits=${this.settings.habitNames.join(" / ")}\n`);
	}

	async toggleCheckin(kind: string, date: string): Promise<void> {
		const entries = new Set(this.settings.checkinLogs[kind] ?? []);
		if (entries.has(date)) {
			entries.delete(date);
		} else {
			entries.add(date);
		}
		this.settings.checkinLogs[kind] = [...entries].sort();
		await this.saveSettings();
		await this.writeDataBackup("checkins.md", `- ${new Date().toISOString()} ${kind} ${date} ${entries.has(date) ? "on" : "off"}\n`);
	}

	async setDailyWords(date: string, words: string[]): Promise<void> {
		this.settings.dailyWords[date] = words
			.map((word) => word.trim())
			.filter(Boolean);
		const file = await this.ensureNote(this.dailyWordsPath(date));
		const body = [
			`# ${date} 单词本`,
			"",
			...this.settings.dailyWords[date].map((word) => `- ${word}`),
			""
		].join("\n");
		await this.app.vault.modify(file, body);
		await this.saveSettings();
		await this.writeDataBackup(
			"daily-words.md",
			`- ${new Date().toISOString()} ${date} ${this.settings.dailyWords[date].join(" / ")}\n`
		);
	}

	dailyWordsPath(date: string): string {
		return `学习记录/英语学习/单词本/${date}`;
	}

	async getDailyWords(date: string): Promise<string[]> {
		const path = normalizePath(`${this.dailyWordsPath(date)}.md`);
		const file = this.app.vault.getAbstractFileByPath(path);
		if (!(file instanceof TFile)) {
			return this.settings.dailyWords[date] ?? [];
		}
		const content = await this.app.vault.cachedRead(file);
		const words = content
			.split("\n")
			.map((line) => line.replace(/^\s*-\s*/, "").trim())
			.filter((line) => line && !line.startsWith("#"));
		this.settings.dailyWords[date] = words;
		await this.saveData(this.settings);
		return words;
	}

	async recordProduction(kind: "study" | "work", date: string, count: number): Promise<void> {
		const current = this.settings.productionLogs[kind]?.[date] ?? 0;
		if (count <= current) return;
		this.settings.productionLogs[kind] = {
			...(this.settings.productionLogs[kind] ?? {}),
			[date]: count
		};
		await this.saveData(this.settings);
		await this.writeDataBackup("production-log.md", `- ${new Date().toISOString()} ${kind} ${date} ${count}\n`);
	}

	async writeDataBackup(fileName: string, text: string): Promise<void> {
		await this.appendToNote(`Museum Desk/Data/${fileName}`, text);
	}

	healthNotePath(date: string): string {
		return `Museum Desk/Health/${date}`;
	}

	async ensureHealthNote(date: string): Promise<TFile> {
		const file = await this.ensureNote(this.healthNotePath(date));
		const content = await this.app.vault.cachedRead(file);
		if (!content.startsWith("---")) {
			const next = this.writeFrontmatter(content, {
				sleep_hours: "0",
				food_calories: "0",
				exercise_minutes: "0",
				period_start: "",
				period_duration_days: "",
				period_phase: ""
			});
			await this.app.vault.modify(file, this.ensureHealthSections(next));
		}
		return file;
	}

	async readHealthDay(date: string, create = false): Promise<HealthDayData> {
		const path = normalizePath(`${this.healthNotePath(date)}.md`);
		const file = this.app.vault.getAbstractFileByPath(path);
		if (!(file instanceof TFile)) {
			if (create) await this.ensureHealthNote(date);
			return this.emptyHealthDay(date);
		}
		const content = await this.app.vault.cachedRead(file);
		const fm = this.parseFrontmatter(content);
		const food = this.parseFoodEntries(content);
		const exercise = this.parseExerciseEntries(content);
		const state = await this.computePeriodState(date);
		return {
			date,
			sleepHours: Number.parseFloat(fm.sleep_hours ?? "0") || 0,
			calories: Number.parseFloat(fm.food_calories ?? "") || food.reduce((sum, item) => sum + item.calories, 0),
			exerciseMinutes: Number.parseFloat(fm.exercise_minutes ?? "") || exercise.reduce((sum, item) => sum + item.minutes, 0),
			periodStart: fm.period_start ?? "",
			periodDuration: Number.parseInt(fm.period_duration_days ?? "0", 10) || 0,
			periodPhase: state.phase || fm.period_phase || "未记录",
			food,
			exercise,
			moodReason: this.readSection(content, "情绪原因"),
			periodSymptoms: this.readSection(content, "经期症状"),
			moodEmoji: await this.getMoodEmoji(date)
		};
	}

	emptyHealthDay(date: string): HealthDayData {
		return {
			date,
			sleepHours: 0,
			calories: 0,
			exerciseMinutes: 0,
			periodStart: "",
			periodDuration: 0,
			periodPhase: "未记录",
			food: [],
			exercise: [],
			moodReason: "",
			periodSymptoms: "",
			moodEmoji: "未记录"
		};
	}

	async saveHealthFrontmatter(date: string, updates: Record<string, string | number>): Promise<void> {
		const file = await this.ensureHealthNote(date);
		const content = await this.app.vault.cachedRead(file);
		const fm = this.parseFrontmatter(content);
		Object.entries(updates).forEach(([key, value]) => {
			fm[key] = `${value}`;
		});
		const state = await this.computePeriodState(date);
		if (state.phase !== "未记录") fm.period_phase = state.phase;
		await this.app.vault.modify(file, this.ensureHealthSections(this.writeFrontmatter(content, fm)));
	}

	async savePeriodRecord(start: string, duration: number): Promise<void> {
		const file = await this.ensureHealthNote(start);
		const content = await this.app.vault.cachedRead(file);
		const fm = this.parseFrontmatter(content);
		fm.period_start = start;
		fm.period_duration_days = `${Math.max(1, duration)}`;
		await this.app.vault.modify(file, this.ensureHealthSections(this.writeFrontmatter(content, fm)));
		const state = await this.computePeriodState(start);
		await this.saveHealthFrontmatter(start, { period_phase: state.phase });
		await this.writeDataBackup("period-records.md", `- ${new Date().toISOString()} start=${start} duration=${duration}\n`);
	}

	async addFoodEntry(date: string, entry: FoodEntry): Promise<void> {
		const file = await this.ensureHealthNote(date);
		const content = await this.app.vault.cachedRead(file);
		const rows = this.parseFoodEntries(content);
		rows.push(entry);
		rows.sort((a, b) => a.time.localeCompare(b.time));
		const body = rows.map((item) => `- ${item.time} | ${item.food} | ${item.calories} kcal`).join("\n");
		const next = this.replaceSection(content, "饮食记录", body);
		const total = rows.reduce((sum, item) => sum + item.calories, 0);
		await this.app.vault.modify(file, this.writeFrontmatter(next, { ...this.parseFrontmatter(next), food_calories: `${total}` }));
	}

	async addExerciseEntry(date: string, entry: ExerciseEntry): Promise<void> {
		const file = await this.ensureHealthNote(date);
		const content = await this.app.vault.cachedRead(file);
		const rows = this.parseExerciseEntries(content);
		rows.push(entry);
		const body = rows.map((item) => `- ${item.type} | ${item.minutes} 分钟${item.note ? ` | ${item.note}` : ""}`).join("\n");
		const next = this.replaceSection(content, "运动记录", body);
		const total = rows.reduce((sum, item) => sum + item.minutes, 0);
		await this.app.vault.modify(file, this.writeFrontmatter(next, { ...this.parseFrontmatter(next), exercise_minutes: `${total}` }));
	}

	async saveHealthSection(date: string, heading: "情绪原因" | "经期症状", text: string): Promise<void> {
		const file = await this.ensureHealthNote(date);
		const content = await this.app.vault.cachedRead(file);
		await this.app.vault.modify(file, this.replaceSection(content, heading, text.trim()));
	}

	async saveMoodReason(date: string, text: string): Promise<void> {
		const reason = text.trim();
		await this.saveHealthSection(date, "情绪原因", reason);
		if (!reason) return;
		const local = new Date(`${date}T00:00:00`).toLocaleDateString("zh-CN");
		await this.appendToNote("Museum Desk/Mood Log.md", `\n- ${local} 情绪原因：${reason}\n`);
	}

	async getPeriodRecords(): Promise<PeriodRecord[]> {
		const records: PeriodRecord[] = [];
		const files = this.app.vault.getMarkdownFiles().filter((file) => file.path.startsWith("Museum Desk/Health/"));
		for (const file of files) {
			const fm = this.parseFrontmatter(await this.app.vault.cachedRead(file));
			const start = fm.period_start;
			const duration = Number.parseInt(fm.period_duration_days ?? "0", 10);
			if (!start || !duration) continue;
			records.push({
				start,
				duration,
				end: this.addDays(start, duration - 1)
			});
		}
		return records
			.filter((record, index, all) => all.findIndex((item) => item.start === record.start) === index)
			.sort((a, b) => a.start.localeCompare(b.start));
	}

	async computePeriodState(date: string): Promise<PeriodState> {
		const records = await this.getPeriodRecords();
		if (!records.length) {
			return { phase: "未记录", start: "", end: "", nextStart: "", progress: 0, offsetFromEnd: 0 };
		}
		const earlier = records.filter((record) => record.start <= date);
		const current = earlier[earlier.length - 1] ?? records[records.length - 1];
		const previous = records.length >= 2 ? records[records.length - 2] : null;
		const interval = previous ? Math.max(18, this.diffDays(previous.start, current.start)) : 28;
		const nextStart = this.addDays(current.start, interval);
		const offsetStart = this.diffDays(current.start, date);
		const offsetEnd = this.diffDays(current.end, date);
		let phase = "未记录";
		if (date >= current.start && date <= current.end) {
			phase = `经期中第 ${offsetStart + 1} 天`;
		} else if (offsetEnd >= 1 && offsetEnd <= 4) {
			phase = "经期后";
		} else if (offsetEnd >= 5 && offsetEnd <= 14) {
			phase = offsetEnd === 10 ? "排卵日" : "排卵期";
		} else if (offsetEnd >= 15 && date < nextStart) {
			phase = "黄体期";
		} else if (date >= nextStart) {
			phase = "经期前";
		}
		const cycleLength = Math.max(1, this.diffDays(current.start, nextStart));
		const progress = Math.min(100, Math.max(0, (this.diffDays(current.start, date) / cycleLength) * 100));
		return { phase, start: current.start, end: current.end, nextStart, progress, offsetFromEnd: offsetEnd };
	}

	parseFrontmatter(content: string): Record<string, string> {
		if (!content.startsWith("---")) return {};
		const end = content.indexOf("\n---", 3);
		if (end === -1) return {};
		return content
			.slice(3, end)
			.split("\n")
			.reduce<Record<string, string>>((acc, line) => {
				const index = line.indexOf(":");
				if (index > -1) acc[line.slice(0, index).trim()] = line.slice(index + 1).trim().replace(/^"|"$/g, "");
				return acc;
			}, {});
	}

	writeFrontmatter(content: string, values: Record<string, string>): string {
		const body = content.startsWith("---") ? content.slice(content.indexOf("\n---", 3) + 4).replace(/^\n/, "") : content;
		const fm = Object.entries(values)
			.map(([key, value]) => `${key}: ${value}`)
			.join("\n");
		return `---\n${fm}\n---\n${body}`;
	}

	ensureHealthSections(content: string): string {
		let next = content;
		["饮食记录", "运动记录", "情绪原因", "经期症状"].forEach((heading) => {
			if (!new RegExp(`^## ${heading}$`, "m").test(next)) {
				next = `${next.trim()}\n\n## ${heading}\n\n`;
			}
		});
		return next;
	}

	readSection(content: string, heading: string): string {
		const match = content.match(new RegExp(`^## ${heading}\\n([\\s\\S]*?)(?=\\n## |$)`, "m"));
		return match?.[1]?.trim() ?? "";
	}

	replaceSection(content: string, heading: string, body: string): string {
		const ensured = this.ensureHealthSections(content);
		const replacement = `## ${heading}\n${body.trim()}\n`;
		return ensured.replace(new RegExp(`## ${heading}\\n[\\s\\S]*?(?=\\n## |$)`), replacement);
	}

	parseFoodEntries(content: string): FoodEntry[] {
		return this.readSection(content, "饮食记录")
			.split("\n")
			.map((line) => line.match(/^-\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(\d+(?:\.\d+)?)\s*kcal/i))
			.filter((match): match is RegExpMatchArray => Boolean(match))
			.map((match) => ({ time: match[1], food: match[2], calories: Number.parseFloat(match[3]) || 0 }));
	}

	parseExerciseEntries(content: string): ExerciseEntry[] {
		return this.readSection(content, "运动记录")
			.split("\n")
			.map((line) => line.match(/^-\s*(.*?)\s*\|\s*(\d+(?:\.\d+)?)\s*分钟(?:\s*\|\s*(.*))?/))
			.filter((match): match is RegExpMatchArray => Boolean(match))
			.map((match) => ({ type: match[1], minutes: Number.parseFloat(match[2]) || 0, note: match[3] ?? "" }));
	}

	async getMoodEmoji(date: string): Promise<string> {
		const file = this.app.vault.getAbstractFileByPath("Museum Desk/Mood Log.md");
		if (!(file instanceof TFile)) return "未记录";
		const content = await this.app.vault.cachedRead(file);
		const local = new Date(`${date}T00:00:00`).toLocaleDateString("zh-CN");
		const rows = content.split("\n").filter((line) => line.includes(local));
		const latest = rows[rows.length - 1] ?? "";
		const emoji = latest.match(/[🙂🙁😐😔😣]/)?.[0] ?? "";
		return this.moodLabel(emoji);
	}

	moodLabel(emoji: string): string {
		return ({ "🙂": "愉快", "🙁": "沮丧", "😐": "平静", "😔": "难过", "😣": "愤怒" } as Record<string, string>)[emoji] ?? "未记录";
	}

	moodValue(mood: string): number {
		return ({
			"🙂": 5,
			"愉快": 5,
			"😐": 4,
			"平静": 4,
			"🙁": 2,
			"沮丧": 2,
			"😔": 2,
			"难过": 2,
			"😣": 1,
			"愤怒": 1
		} as Record<string, number>)[mood] ?? 0;
	}

	addDays(date: string, days: number): string {
		const next = new Date(`${date}T00:00:00`);
		next.setDate(next.getDate() + days);
		return this.todayKey(next);
	}

	diffDays(start: string, end: string): number {
		return Math.floor((new Date(`${end}T00:00:00`).getTime() - new Date(`${start}T00:00:00`).getTime()) / 86_400_000);
	}

	rangeDates(range: HealthRange): string[] {
		const length = range === "today" ? 1 : range === "week" ? 7 : 30;
		const today = new Date();
		return Array.from({ length }, (_, index) => {
			const day = new Date(today);
			day.setDate(today.getDate() - (length - 1 - index));
			return this.todayKey(day);
		});
	}

	async findOpenTasks(limit = 6): Promise<TaskHit[]> {
		const stats = await this.getTodayTaskStats();
		return stats.tasks.filter((task) => !task.done).slice(0, limit);
	}

	async getTodayTaskStats(): Promise<TodayTaskStats> {
		const hits: TaskHit[] = [];
		const today = this.todayKey();
		const files = this.app.vault
			.getMarkdownFiles()
			.filter((file) => !file.path.startsWith("Museum Desk/Pages/"));
		for (const file of files) {
			const content = await this.app.vault.cachedRead(file);
			const lines = content.split("\n");
			lines.forEach((line, index) => {
				const match = line.match(/^\s*-\s\[([ xX])\]\s(.+)/);
				if (!match) return;
				if (!this.isTodayTask(match[2], today)) return;
				hits.push({
					file,
					line: index,
					text: match[2],
					done: match[1].toLowerCase() === "x"
				});
			});
		}
		return {
			total: hits.length,
			open: hits.filter((task) => !task.done).length,
			tasks: hits
		};
	}

	async taskCompletionCounts(days: Date[]): Promise<number[]> {
		const keys = days.map((day) => this.todayKey(day));
		const counts = Object.fromEntries(keys.map((key) => [key, 0])) as Record<string, number>;
		for (const file of this.app.vault.getMarkdownFiles()) {
			if (file.path.startsWith("Museum Desk/Pages/")) continue;
			const content = await this.app.vault.cachedRead(file);
			content.split("\n").forEach((line) => {
				if (!/^\s*-\s\[x\]/i.test(line)) return;
				const dates = this.extractTaskDates(line, "✅");
				dates.forEach((date) => {
					if (date in counts) counts[date] += 1;
				});
			});
		}
		return keys.map((key) => counts[key] ?? 0);
	}

	async moodCounts(days: Date[]): Promise<number[]> {
		const keys = days.map((day) => day.toLocaleDateString("zh-CN"));
		const counts = Object.fromEntries(keys.map((key) => [key, 0])) as Record<string, number>;
		const file = this.app.vault.getAbstractFileByPath("Museum Desk/Mood Log.md");
		if (!(file instanceof TFile)) return keys.map(() => 0);
		const content = await this.app.vault.cachedRead(file);
		content.split("\n").forEach((line) => {
			for (const key of keys) {
				if (line.includes(key)) counts[key] += 1;
			}
		});
		return keys.map((key) => counts[key] ?? 0);
	}

	isTodayTask(text: string, today: string): boolean {
		const dueDates = this.extractTaskDates(text, "📅");
		const scheduledDates = this.extractTaskDates(text, "⏳");
		if ([...dueDates, ...scheduledDates].includes(today)) {
			return true;
		}
		if (!text.includes("🔁")) {
			return false;
		}
		const startDates = this.extractTaskDates(text, "🛫");
		const allDates = [...dueDates, ...scheduledDates, ...startDates];
		if (!allDates.length) {
			return true;
		}
		return allDates.some((date) => date <= today);
	}

	extractTaskDates(text: string, marker: string): string[] {
		const regex = new RegExp(`${marker}\\s*(\\d{4}-\\d{2}-\\d{2})`, "g");
		const dates: string[] = [];
		let match: RegExpExecArray | null;
		while ((match = regex.exec(text)) !== null) {
			dates.push(match[1]);
		}
		return dates;
	}

	async countTodayProduction(folderPath: string): Promise<number> {
		const today = this.todayKey();
		const todayStart = new Date(`${today}T00:00:00`).getTime();
		const files = this.app.vault
			.getMarkdownFiles()
			.filter((file) => file.path.startsWith(`${folderPath}/`) && file.stat.mtime >= todayStart);
		let total = 0;
		for (const file of files) {
			const content = await this.app.vault.cachedRead(file);
			total += this.countContentUnits(content);
		}
		return total;
	}

	countContentUnits(content: string): number {
		const stripped = content
			.replace(/```[\s\S]*?```/g, "")
			.replace(/[#>*_\-\[\]()`]/g, " ")
			.trim();
		const latinWords = stripped.match(/[A-Za-z]+(?:[-'][A-Za-z]+)?/g)?.length ?? 0;
		const cjkChars = stripped.match(/[\u4e00-\u9fff]/g)?.length ?? 0;
		return latinWords + cjkChars;
	}

	async refreshProductionLogs(): Promise<void> {
		const today = this.todayKey();
		const study = await this.countTodayProduction("学习记录");
		const work = await this.countTodayProduction("工作记录");
		await this.recordProduction("study", today, study);
		await this.recordProduction("work", today, work);
	}

	productionLevel(count: number): number {
		if (count >= 1500) return 4;
		if (count >= 800) return 3;
		if (count >= 250) return 2;
		if (count > 0) return 1;
		return 0;
	}

	async completeTask(task: TaskHit): Promise<void> {
		await this.app.vault.process(task.file, (content) => {
			const lines = content.split("\n");
			const doneLine = lines[task.line].replace(/\[\s\]/, "[x]");
			lines[task.line] = doneLine.includes("✅") ? doneLine : `${doneLine} ✅ ${this.todayKey()}`;
			return lines.join("\n");
		});
	}
}

class MuseumDeskHomeView extends ItemView {
	plugin: MuseumDeskPlugin;
	private timer: number | null = null;
	private timerRunning = false;
	private focusDate = "";
	private pendingFocusSeconds = 0;
	private heatmapDate = new Date();
	private heatmapMode: "month" | "year" = "month";
	private heroMode: HeroMode = "day";

	constructor(leaf: WorkspaceLeaf, plugin: MuseumDeskPlugin) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return VIEW_TYPE_MUSEUM_HOME;
	}

	getDisplayText(): string {
		return DASHBOARD_TITLE;
	}

	getIcon(): string {
		return "layout-dashboard";
	}

	async onOpen(): Promise<void> {
		this.containerEl.addClass("museum-home-view");
		this.focusDate = this.plugin.todayKey();
		await this.render();
		window.requestAnimationFrame(() => this.scrollToTop());
		this.timer = window.setInterval(() => this.tick(), 1000);
	}

	async onClose(): Promise<void> {
		if (this.timer !== null) window.clearInterval(this.timer);
		await this.flushFocusSeconds();
	}

	async render(): Promise<void> {
		const root = this.contentEl;
		root.empty();
		root.addClass("museum-home-view-content");

		const grid = root.createDiv({ cls: "museum-home-grid" });
		this.renderHero(grid);
		this.renderStudy(grid);
		this.renderFocus(grid);
			this.renderNav(grid);
			await this.renderWords(grid);
			await this.renderTasks(grid);
			this.renderCapture(grid);
			await this.renderMood(grid);
			this.renderHealth(grid);
			await this.renderWorkProgress(grid);
		await this.plugin.refreshProductionLogs();
		this.renderHeatmaps(grid);
	}

	scrollToTop(): void {
		const scroller = this.containerEl.querySelector<HTMLElement>(".view-content");
		if (scroller) scroller.scrollTop = 0;
	}

	renderHero(grid: HTMLElement): void {
		const card = this.card(grid, "hero museum-art-hero", "今日焦点", "更换图片", () => {
			new ImagePathModal(this.app, "heroImage", this.plugin).open();
		});
		card.createEl("h1", { text: this.plugin.settings.heroTitle });
		card.createEl("p", { cls: "museum-card-kicker", text: "专注当下，长期主义" });
		const display = this.heroDisplay(new Date());
		card.createEl("div", { cls: "museum-large-date", text: display.label });
		card.createEl("div", { cls: this.heroMode === "day" ? "museum-clock" : "museum-hero-value", text: display.value });
		const switches = card.createDiv({ cls: "museum-segments" });
		(["day", "week", "month", "year"] as HeroMode[]).forEach((mode) => {
			const button = switches.createEl("button", {
				cls: this.heroMode === mode ? "is-active" : "",
				text: ({ day: "日", week: "周", month: "月", year: "年" } as Record<HeroMode, string>)[mode]
			});
			button.addEventListener("click", async () => {
				this.heroMode = mode;
				await this.render();
			});
		});
		card.createEl("blockquote", {
			text: "真正的自由，是专注自己的热爱并把它做到极致。"
		});
	}

	heroDisplay(date: Date): { label: string; value: string } {
		if (this.heroMode === "week") {
			return { label: `${date.getFullYear()}年`, value: `本年第 ${this.isoWeek(date)} 周` };
		}
		if (this.heroMode === "month") {
			return { label: `${date.getFullYear()}年`, value: date.toLocaleString("en-US", { month: "long" }) };
		}
		if (this.heroMode === "year") {
			return { label: "Current Year", value: `${date.getFullYear()}` };
		}
		return {
			label: `${date.getMonth() + 1}月${date.getDate()}日  星期${"日一二三四五六"[date.getDay()]}`,
			value: this.formatClock(date)
		};
	}

	isoWeek(date: Date): number {
		const current = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
		const day = current.getUTCDay() || 7;
		current.setUTCDate(current.getUTCDate() + 4 - day);
		const yearStart = new Date(Date.UTC(current.getUTCFullYear(), 0, 1));
		return Math.ceil((((current.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7);
	}

	renderStudy(grid: HTMLElement): void {
		const card = this.card(grid, "study museum-art-study", "学习计时 / 连续打卡", "更换图片", () => {
			new ImagePathModal(this.app, "studyImage", this.plugin).open();
		});
		const seconds = this.obsidianUsageSeconds();
		const parts = this.durationParts(seconds);
		card.createEl("h2", { text: this.plugin.settings.studyTitle });
		const counter = card.createDiv({ cls: "museum-usage-counter" });
		[
			["天", parts.days],
			["时", parts.hours],
			["分", parts.minutes],
			["秒", parts.seconds]
		].forEach(([label, value]) => {
			const item = counter.createDiv({ cls: "museum-usage-part" });
			item.createEl("strong", { text: `${value}`.padStart(2, "0") });
			item.createEl("span", { text: `${label}` });
		});
		card.createEl("div", { cls: "museum-streak", text: `从 ${this.plugin.settings.installDate} 开始记录` });
	}

	renderFocus(grid: HTMLElement): void {
		const card = this.card(grid, "focus museum-art-focus", "专注森林", "更换图片", () => {
			new ImagePathModal(this.app, "focusImage", this.plugin).open();
		});
		card.createEl("h3", { text: this.plugin.settings.focusTitle });
		card.createEl("div", {
			cls: "museum-focus-time",
			text: this.formatDuration(this.todayFocusSeconds())
		});
		card.createEl("p", { text: "开启专注，远离干扰" });
		const button = card.createEl("button", {
			cls: "museum-primary-button",
			text: this.timerRunning ? "暂停专注" : "开始专注"
		});
		button.addEventListener("click", async () => {
			if (this.timerRunning) {
				await this.flushFocusSeconds();
			}
			this.timerRunning = !this.timerRunning;
			void this.render();
		});
	}

	renderNav(grid: HTMLElement): void {
		const card = this.card(grid, "nav", "", "");
		const nav = card.createDiv({ cls: "museum-home-nav" });
		const items: Array<[string, string, string, string]> = [
				["book-open", "英语学习", "单词 · 阅读 · 听力", "学习记录/英语学习"],
				["archive", "知识库", "笔记 · 索引 · 知识脉络", "学习记录"],
				["file-pen", "随手记", "灵感 · 日记 · 闪念", "Museum Desk"],
				["pen-tool", "工作记录", "家教 · 项目 · 输出", "工作记录/工作记录主页"],
				["calendar-check", "任务管理", "清单 · 计划 · 待办", "学习记录/task 命令面板/未命名"],
			["smile", "情绪记录", "心情 · 复盘 · 调节", "Museum Desk/Mood Log"],
			["heart-pulse", "健康追踪", "运动 · 睡眠 · 饮食", ""]
		];
		for (const [icon, title, note, path] of items) {
			const button = nav.createEl("button", { cls: "museum-space-button" });
			button.createSpan({ cls: `museum-lucide lucide-${icon}` });
			const label = button.createSpan();
				label.createEl("strong", { text: title });
				label.createEl("small", { text: note });
				button.addEventListener("click", () => {
					if (title === "健康追踪") {
						void this.plugin.activateHealthView();
					} else if (["英语学习", "知识库", "随手记"].includes(title)) {
						void this.plugin.openFolder(path);
					} else {
						void this.plugin.openPath(path);
					}
				});
			}
		}

	async renderWords(grid: HTMLElement): Promise<void> {
		const today = this.plugin.todayKey();
		const words = await this.plugin.getDailyWords(today);
		const card = this.card(grid, "words", "今日单词", "编辑", () => {
			new DailyWordsModal(this.app, this.plugin).open();
		});
		card.createEl("div", { cls: "museum-word-score", text: `${words.length} / 20` });
		if (!words.length) {
			card.createEl("p", { cls: "museum-empty", text: "今天还没有添加单词。" });
		}
		for (const word of words) {
			const row = card.createDiv({ cls: "museum-list-row" });
			row.createSpan({ text: word });
			row.createSpan({ cls: "museum-dot" });
		}
		card.createEl("p", { cls: "museum-source", text: `来自：学习记录/英语学习/单词本/${today}` });
	}

	async renderTasks(grid: HTMLElement): Promise<void> {
		const card = this.card(grid, "tasks", "今日任务", "+", () => {
			void this.plugin.openPath("学习记录/task 命令面板/未命名");
		});
		const tasks = await this.plugin.findOpenTasks(6);
		if (!tasks.length) {
			card.createEl("p", { cls: "museum-empty", text: "今天没有未完成任务。" });
			return;
		}
			for (const task of tasks) {
				const row = card.createEl("label", { cls: "museum-task-row" });
				const input = row.createEl("input", { type: "checkbox" });
				row.createSpan({ text: this.taskDescription(task.text) });
				input.addEventListener("change", async () => {
				await this.plugin.completeTask(task);
				new Notice("任务已完成");
				await this.render();
			});
		}
		card.createEl("p", { cls: "museum-source", text: `已显示 ${tasks.length} 个真实任务` });
	}

	renderCapture(grid: HTMLElement): void {
		const card = this.card(grid, "capture", "快速捕捉", "+");
		const input = card.createEl("textarea", {
			cls: "museum-capture-input",
			attr: { placeholder: "想法 / 灵感 / 待办..." }
		});
		const button = card.createEl("button", { cls: "museum-primary-button", text: "写入收集箱" });
		button.addEventListener("click", async () => {
			const text = input.value.trim();
			if (!text) return;
			const stamp = new Date().toLocaleString("zh-CN");
			await this.plugin.appendToNote("Museum Desk/Inbox.md", `\n- ${text}  #capture\n  - ${stamp}\n`);
			input.value = "";
			new Notice("已写入 Museum Desk/Inbox");
		});
	}

		async renderMood(grid: HTMLElement): Promise<void> {
			const card = this.card(grid, "mood", "本周情绪", "");
			const moods = ["🙂", "🙁", "😐", "😔", "😣"];
		const row = card.createDiv({ cls: "museum-mood-row" });
		moods.forEach((mood) => {
			const button = row.createEl("button", { text: mood });
			button.addEventListener("click", async () => {
				await this.plugin.appendToNote("Museum Desk/Mood Log.md", `\n- ${new Date().toLocaleDateString("zh-CN")} ${mood}\n`);
					new Notice("已记录情绪");
					await this.render();
				});
			});
			card.createEl("p", { cls: "museum-source", text: "点击表情会写入 Museum Desk/Mood Log，并同步到健康追踪。" });
		}

	renderHealth(grid: HTMLElement): void {
		const card = this.card(grid, "health", "健康习惯", "编辑", () => {
			new HabitEditorModal(this.app, this.plugin).open();
		});
		const today = this.plugin.todayKey();
		this.plugin.settings.habitNames.forEach((habit) => {
			const row = card.createEl("label", { cls: "museum-habit-row" });
			const input = row.createEl("input", { type: "checkbox" });
			input.checked = (this.plugin.settings.habitLogs[habit] ?? []).includes(today);
			row.createSpan({ text: habit });
			row.createSpan({ cls: "museum-habit-days", text: `${this.plugin.settings.habitLogs[habit]?.length ?? 0}天` });
			input.addEventListener("change", async () => {
				await this.plugin.toggleHabit(habit, input.checked);
				new Notice("已记录健康习惯");
				await this.render();
			});
		});
	}

		async renderWorkProgress(grid: HTMLElement): Promise<void> {
			const card = this.card(grid, "writing", "工作进度", "...");
			const stats = await this.plugin.getTodayTaskStats();
			const done = Math.max(0, stats.total - stats.open);
			const percent = stats.total > 0 ? Math.round((done / stats.total) * 100) : 0;
			const ring = card.createEl("div", { cls: "museum-ring", text: `${percent}%` });
			ring.style.setProperty("--museum-ring-percent", `${percent}%`);
			card.createEl("p", { text: `今日已完成 ${done} / 今日任务 ${stats.total}` });
			card.createEl("p", { cls: "museum-source", text: "统计 due 今日、scheduled 今日、今日循环任务" });
			const status = percent === 100 ? "今天的任务已经收束完成。" : stats.total ? "继续推进，完成率会实时更新。" : "今天暂时没有计划任务。";
			card.createEl("p", { cls: "museum-progress-note", text: status });
		}

		renderHeatmaps(grid: HTMLElement): void {
			const card = this.card(grid, "heatmaps", "", "");
		const panels: Array<[string, string]> = [
			["study", "学习打卡"],
			["work", "工作记录"],
			["reading", "阅读记录"],
			["exercise", "运动记录"]
			];
			panels.forEach(([kind, title]) => {
				const panel = card.createDiv({ cls: "museum-heatmap-panel" });
				const header = panel.createDiv({ cls: "museum-heatmap-title" });
				header.createEl("h4", { text: title });
				const controls = header.createDiv({ cls: "museum-heatmap-controls" });
				const prev = controls.createEl("button", { text: "‹" });
				const toggle = controls.createEl("button", { cls: "museum-heatmap-period", text: this.periodLabel() });
				const next = controls.createEl("button", { text: "›" });
				prev.addEventListener("click", async () => {
					this.shiftHeatmap(-1);
					await this.render();
				});
				toggle.addEventListener("click", async () => {
					this.heatmapMode = this.heatmapMode === "month" ? "year" : "month";
					await this.render();
				});
				next.addEventListener("click", async () => {
					this.shiftHeatmap(1);
					await this.render();
				});
				const heat = panel.createDiv({ cls: "museum-month-heatmap" });
				const dates = this.heatmapDates();
				const logs = new Set(this.plugin.settings.checkinLogs[kind] ?? []);
			dates.forEach((date) => {
				const production = kind === "study" || kind === "work"
					? this.plugin.settings.productionLogs[kind]?.[date.key] ?? 0
					: 0;
				const focusSeconds = this.plugin.settings.focusSecondsByDate[date.key] ?? 0;
				const checked = logs.has(date.key) || production > 0 || (kind === "study" && focusSeconds > 0);
				const level = kind === "study" || kind === "work"
					? this.plugin.productionLevel(production + (kind === "study" ? Math.floor(focusSeconds / 60) : 0))
					: checked ? 3 : 0;
				const button = heat.createEl("button", {
					cls: checked ? `is-checked level-${level}` : "",
					attr: { "aria-label": `${title} ${date.key}` }
				});
				button.createSpan({ cls: "museum-heatmap-day", text: `${date.day}` });
				button.createSpan({ cls: "museum-heatmap-weekday", text: date.weekday });
				button.addEventListener("click", async () => {
					if (kind === "study" || kind === "work") {
						new Notice("学习记录和工作记录按当天产出字数自动上色。");
						return;
					}
					await this.plugin.toggleCheckin(kind, date.key);
					await this.render();
				});
			});
				panel.createEl("p", {
					text: kind === "study" || kind === "work"
						? `当前范围有产出 ${dates.filter((date) => (this.plugin.settings.productionLogs[kind]?.[date.key] ?? 0) > 0).length} 天`
						: `当前范围打卡 ${dates.filter((date) => logs.has(date.key)).length} 天`
				});
		});
	}

	async flushFocusSeconds(): Promise<void> {
		if (this.pendingFocusSeconds <= 0) return;
		const seconds = this.pendingFocusSeconds;
		this.pendingFocusSeconds = 0;
		await this.plugin.addFocusSeconds(seconds);
	}

	todayFocusSeconds(): number {
		return (this.plugin.settings.focusSecondsByDate[this.plugin.todayKey()] ?? 0) + this.pendingFocusSeconds;
	}

	async handleMidnight(): Promise<void> {
		const today = this.plugin.todayKey();
		if (today === this.focusDate) return;
		await this.flushFocusSeconds();
		this.focusDate = today;
		await this.render();
	}

		monthDates(date: Date): Array<{ key: string; day: number; weekday: string }> {
		const year = date.getFullYear();
		const month = date.getMonth();
		const last = new Date(year, month + 1, 0).getDate();
		return Array.from({ length: last }, (_, index) => {
			const current = new Date(year, month, index + 1);
			return {
				key: this.plugin.todayKey(current),
				day: index + 1,
				weekday: "日一二三四五六"[current.getDay()]
			};
			});
		}

		heatmapDates(): Array<{ key: string; day: number; weekday: string }> {
			if (this.heatmapMode === "month") {
				return this.monthDates(this.heatmapDate);
			}
			const year = this.heatmapDate.getFullYear();
			const dates: Array<{ key: string; day: number; weekday: string }> = [];
			for (let month = 0; month < 12; month += 1) {
				dates.push(...this.monthDates(new Date(year, month, 1)));
			}
			return dates;
		}

		monthLabel(date: Date): string {
			return `${date.getFullYear()}年${date.getMonth() + 1}月`;
		}

		periodLabel(): string {
			if (this.heatmapMode === "year") {
				return `${this.heatmapDate.getFullYear()}年`;
			}
			return this.monthLabel(this.heatmapDate);
		}

		shiftHeatmap(step: number): void {
			const current = this.heatmapDate;
			this.heatmapDate = this.heatmapMode === "year"
				? new Date(current.getFullYear() + step, current.getMonth(), 1)
				: new Date(current.getFullYear(), current.getMonth() + step, 1);
		}

		pastSevenDays(): Date[] {
			const today = new Date();
			return Array.from({ length: 7 }, (_, index) => {
				const day = new Date(today);
				day.setDate(today.getDate() - (6 - index));
				return day;
			});
		}

	dayOfYear(date: Date): number {
		const start = new Date(date.getFullYear(), 0, 0);
		return Math.floor((date.getTime() - start.getTime()) / 86_400_000);
	}

	daysInYear(year: number): number {
		return new Date(year, 1, 29).getMonth() === 1 ? 366 : 365;
	}

	obsidianUsageSeconds(): number {
		const start = new Date(`${this.plugin.settings.installDate || this.plugin.todayKey()}T00:00:00`).getTime();
		return Math.max(0, Math.floor((Date.now() - start) / 1000));
	}

	durationParts(totalSeconds: number): { days: number; hours: number; minutes: number; seconds: number } {
		const days = Math.floor(totalSeconds / 86_400);
		const hours = Math.floor((totalSeconds % 86_400) / 3600);
		const minutes = Math.floor((totalSeconds % 3600) / 60);
		const seconds = totalSeconds % 60;
		return { days, hours, minutes, seconds };
	}

	card(parent: HTMLElement, area: string, title: string, actionText: string, action?: () => void): HTMLElement {
		const card = parent.createDiv({ cls: `museum-live-card area-${area}` });
		if (title || actionText) {
			const header = card.createDiv({ cls: "museum-live-card-header" });
			if (title) header.createEl("h3", { text: title });
			if (actionText) {
				const button = header.createEl("button", { text: actionText });
				if (action) button.addEventListener("click", action);
			}
		}

		return card;
	}

	taskDescription(text: string): string {
		return text
			.replace(/#task\b/g, "")
			.replace(/\s*[📅⏳🛫✅➕🔁]\s*[^📅⏳🛫✅➕🔁#]+/g, " ")
			.replace(/\s*[⏫🔺🔼🔽⏬]\s*/g, " ")
			.replace(/#[^\s#]+/g, " ")
			.replace(/\s+/g, " ")
			.trim();
	}

	tick(): void {
		void this.handleMidnight();
		const clock = this.contentEl.querySelector<HTMLElement>(".museum-clock");
		if (clock && this.heroMode === "day") clock.setText(this.formatClock(new Date()));
		const parts = this.durationParts(this.obsidianUsageSeconds());
		const usageParts = this.contentEl.querySelectorAll<HTMLElement>(".museum-usage-part strong");
		[parts.days, parts.hours, parts.minutes, parts.seconds].forEach((value, index) => {
			usageParts[index]?.setText(`${value}`.padStart(2, "0"));
		});
		if (this.timerRunning) {
			this.pendingFocusSeconds += 1;
			const focus = this.contentEl.querySelector<HTMLElement>(".museum-focus-time");
			if (focus) focus.setText(this.formatDuration(this.todayFocusSeconds()));
			if (this.pendingFocusSeconds >= 10) {
				void this.flushFocusSeconds();
			}
		}
	}

	formatClock(date: Date): string {
		return date.toLocaleTimeString("zh-CN", { hour12: false });
	}

	formatDuration(seconds: number): string {
		const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
		const secs = (seconds % 60).toString().padStart(2, "0");
		return `${mins} : ${secs}`;
	}

		barChart(parent: HTMLElement, values: number[]): void {
			const chart = parent.createDiv({ cls: "museum-bar-chart" });
			const max = Math.max(1, ...values);
			values.forEach((value) => {
				const bar = chart.createSpan();
				bar.style.height = `${12 + (value / max) * 52}px`;
				bar.setAttr("aria-label", `${value}`);
			});
		}

		lineChart(parent: HTMLElement, values: number[]): void {
			const chart = parent.createDiv({ cls: "museum-line-chart" });
			const max = Math.max(1, ...values);
			values.forEach((value) => {
				const bar = chart.createSpan();
				bar.style.height = `${10 + (value / max) * 54}px`;
				bar.setAttr("aria-label", `${value}`);
			});
		}
}

class MuseumDeskHealthView extends ItemView {
	plugin: MuseumDeskPlugin;
	private range: HealthRange = "today";

	constructor(leaf: WorkspaceLeaf, plugin: MuseumDeskPlugin) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return VIEW_TYPE_HEALTH_DASHBOARD;
	}

	getDisplayText(): string {
		return HEALTH_DASHBOARD_TITLE;
	}

	getIcon(): string {
		return "heart-pulse";
	}

	async onOpen(): Promise<void> {
		this.containerEl.addClass("museum-health-view");
		await this.render();
	}

	async render(): Promise<void> {
		const root = this.contentEl;
		root.empty();
		root.addClass("museum-health-view-content");
		const dates = this.plugin.rangeDates(this.range);
		const days: HealthDayData[] = [];
		for (const date of dates) {
			days.push(await this.plugin.readHealthDay(date, date === this.plugin.todayKey()));
		}
		const today = days[days.length - 1] ?? this.plugin.emptyHealthDay(this.plugin.todayKey());
		const period = await this.plugin.computePeriodState(today.date);
		const grid = root.createDiv({ cls: "museum-health-grid" });
		await this.renderHero(grid, today);
		this.renderRangeTabs(grid);
		this.renderSummary(grid, today, days);
		this.renderPeriod(grid, today, period);
		this.renderTrends(grid, days);
		if (this.range === "month") this.renderCycleMood(grid, days);
		this.renderFoodMood(grid, today);
		this.renderRecap(grid, days, period);
	}

	async renderHero(grid: HTMLElement, today: HealthDayData): Promise<void> {
		const card = this.card(grid, "hero museum-health-hero");
		const image = this.plugin.settings.cardImages.healthHero || this.plugin.settings.heroImage;
		const resolved = this.plugin.resolveImage(image);
		if (resolved) card.style.setProperty("--museum-health-image", `url("${resolved}")`);
		const header = card.createDiv({ cls: "museum-health-hero-header" });
		header.createEl("span", { text: "健康追踪" });
		header.createEl("button", { text: "更换背景图" }).addEventListener("click", () => {
			new CardImagePathModal(this.app, this.plugin, "healthHero", "健康仪表盘背景").open();
		});
		card.createEl("h1", { text: "身体是一座需要温柔记录的博物馆" });
		card.createEl("p", { text: `今天：睡眠 ${today.sleepHours}h / 摄入 ${today.calories} kcal / 运动 ${today.exerciseMinutes} 分钟` });
	}

	renderRangeTabs(grid: HTMLElement): void {
		const card = this.card(grid, "tabs");
		const image = this.plugin.settings.cardImages.healthTabs || this.plugin.settings.studyImage || "Museum Desk/Assets/study-rain-street.jpg";
		const resolved = this.plugin.resolveImage(image);
		if (resolved) card.style.setProperty("--museum-health-tabs-image", `url("${resolved}")`);
		const header = card.createDiv({ cls: "museum-health-tabs-header" });
		header.createSpan({ text: "视角切换" });
		header.createEl("button", { text: "更换背景图" }).addEventListener("click", () => {
			new CardImagePathModal(this.app, this.plugin, "healthTabs", "健康视角切换背景").open();
		});
		const tabs = card.createDiv({ cls: "museum-health-tabs" });
		([
			["today", "今日"],
			["week", "本周"],
			["month", "本月"]
		] as Array<[HealthRange, string]>).forEach(([range, label]) => {
			const button = tabs.createEl("button", { cls: this.range === range ? "is-active" : "", text: label });
			button.addEventListener("click", async () => {
				this.range = range;
				await this.render();
			});
		});
	}

	renderSummary(grid: HTMLElement, today: HealthDayData, days: HealthDayData[]): void {
		const card = this.card(grid, "summary");
		const summary = card.createDiv({ cls: "museum-health-summary" });
		this.metric(summary, "今日睡眠", `${today.sleepHours.toFixed(1)}h`, "目标 8 小时", async (value) => {
			await this.plugin.saveHealthFrontmatter(today.date, { sleep_hours: value });
			await this.render();
		});
		this.metric(summary, "饮食热量", `${today.calories} kcal`, `窗口均值 ${Math.round(this.avg(days.map((day) => day.calories)))} kcal`);
		this.metric(summary, "运动时长", `${today.exerciseMinutes} 分钟`, `窗口累计 ${days.reduce((sum, day) => sum + day.exerciseMinutes, 0)} 分钟`);
	}

	metric(parent: HTMLElement, title: string, value: string, note: string, save?: (value: number) => Promise<void>): void {
		const item = parent.createDiv({ cls: "museum-health-metric" });
		item.createEl("span", { text: title });
		item.createEl("strong", { text: value });
		item.createEl("small", { text: note });
		if (save) {
			const row = item.createDiv({ cls: "museum-inline-input" });
			const input = row.createEl("input", { type: "number", attr: { step: "0.5", min: "0", placeholder: "记录" } });
			row.createEl("button", { text: "保存" }).addEventListener("click", async () => {
				const parsed = Number.parseFloat(input.value);
				if (!Number.isFinite(parsed)) return;
				await save(parsed);
			});
		}
	}

	renderPeriod(grid: HTMLElement, today: HealthDayData, period: PeriodState): void {
		const card = this.card(grid, "period");
		this.sectionTitle(card, "经期记录与预测");
		const controls = card.createDiv({ cls: "museum-period-controls" });
		const start = controls.createEl("input", { type: "date" });
		start.value = period.start || today.date;
		const duration = controls.createEl("input", { type: "number", value: `${today.periodDuration || 7}`, attr: { min: "1" } });
		controls.createEl("button", { text: "保存经期" }).addEventListener("click", async () => {
			await this.plugin.savePeriodRecord(start.value || today.date, Number.parseInt(duration.value || "7", 10));
			new Notice("经期记录已保存");
			await this.render();
		});
		const status = card.createDiv({ cls: "museum-period-status" });
		status.createEl("strong", { text: period.phase });
		status.createEl("span", { text: period.start ? `本次 ${period.start} 至 ${period.end}` : "尚未记录本次经期" });
		status.createEl("span", { text: period.nextStart ? `预测下次开始：${period.nextStart}` : "记录后会自动预测下次开始日期" });
		const bar = card.createDiv({ cls: "museum-cycle-bar" });
		bar.createSpan({ cls: "period-menstruation" });
		bar.createSpan({ cls: "period-after" });
		bar.createSpan({ cls: "period-ovulation" });
		bar.createSpan({ cls: "period-luteal" });
		const marker = bar.createSpan({ cls: "period-marker" });
		marker.style.left = `${period.progress}%`;
		const symptoms = card.createEl("textarea", {
			cls: "museum-health-textarea",
			attr: { placeholder: "经期症状备注：痛经、流量、体感..." }
		});
		symptoms.value = today.periodSymptoms;
		card.createEl("button", { cls: "museum-primary-button", text: "保存症状备注" }).addEventListener("click", async () => {
			await this.plugin.saveHealthSection(today.date, "经期症状", symptoms.value);
			new Notice("症状备注已保存");
		});
	}

	renderTrends(grid: HTMLElement, days: HealthDayData[]): void {
		const sleep = this.card(grid, "sleep");
		const exercise = this.card(grid, "exercise");
		this.sectionTitle(sleep, "睡眠趋势");
		this.lineChart(sleep, days.map((day) => day.sleepHours), 8);
		sleep.createEl("p", { cls: "museum-source", text: "横线为 8 小时目标" });
		this.sectionTitle(exercise, "运动趋势");
		this.lineChart(exercise, days.map((day) => day.exerciseMinutes), 30);
		exercise.createEl("p", { cls: "museum-source", text: "虚线为每日 30 分钟目标" });
		exercise.createEl("button", { cls: "museum-primary-button", text: "添加运动" }).addEventListener("click", () => {
			new ExerciseEntryModal(this.app, this.plugin, async () => this.render()).open();
		});
	}

	renderCycleMood(grid: HTMLElement, days: HealthDayData[]): void {
		const card = this.card(grid, "cycleMood");
		this.sectionTitle(card, "月度经期-情绪关联");
		const chart = card.createDiv({ cls: "museum-cycle-mood-chart" });
		days.forEach((day) => {
			const value = this.plugin.moodValue(day.moodEmoji);
			const column = chart.createDiv({ cls: `phase-${this.phaseClass(day.periodPhase)}` });
			column.createSpan({ cls: "mood-dot" }).style.bottom = `${Math.max(8, value * 18)}%`;
			column.createEl("small", { text: day.date.slice(8) });
		});
	}

	renderFoodMood(grid: HTMLElement, today: HealthDayData): void {
		const food = this.card(grid, "food");
		this.sectionTitle(food, "饮食流水账");
		if (!today.food.length) food.createEl("p", { cls: "museum-empty", text: "今天还没有饮食记录。" });
		today.food.forEach((item) => {
			food.createDiv({ cls: "museum-health-list-row", text: `${item.time}  ${item.food}  ${item.calories} kcal` });
		});
		food.createEl("strong", { text: `今日总热量：${today.calories} kcal` });
		food.createEl("button", { cls: "museum-primary-button", text: "添加饮食" }).addEventListener("click", () => {
			new FoodEntryModal(this.app, this.plugin, async () => this.render()).open();
		});

		const mood = this.card(grid, "moodDetail");
		this.sectionTitle(mood, "情绪原因");
		mood.createEl("p", { cls: "museum-source", text: "这里不再显示首页情绪状态；保存后会同时写入健康日记和 Mood Log。" });
		const textarea = mood.createEl("textarea", {
			cls: "museum-health-textarea",
			attr: { placeholder: "今天这个情绪背后的原因..." }
		});
		textarea.value = today.moodReason;
		mood.createEl("button", { cls: "museum-primary-button", text: "保存情绪原因" }).addEventListener("click", async () => {
			await this.plugin.saveMoodReason(today.date, textarea.value);
			new Notice("情绪原因已保存");
		});
	}

	renderRecap(grid: HTMLElement, days: HealthDayData[], period: PeriodState): void {
		const card = this.card(grid, "recap");
		this.sectionTitle(card, "目标复盘总结");
		const text = this.recapText(days, period);
		text.split("\n").forEach((line) => card.createEl("p", { text: line }));
		const actions = card.createDiv({ cls: "museum-health-actions" });
		actions.createEl("button", { text: "复制复盘文本" }).addEventListener("click", async () => {
			await navigator.clipboard.writeText(text);
			new Notice("复盘文本已复制");
		});
		actions.createEl("button", { text: "存入今日日记" }).addEventListener("click", async () => {
			const target = days[days.length - 1]?.date ?? this.plugin.todayKey();
			await this.plugin.appendToNote(this.plugin.healthNotePath(target), `\n## 健康复盘\n${text}\n`);
			new Notice("已写入健康日记");
		});
	}

	recapText(days: HealthDayData[], period: PeriodState): string {
		const sleepAvg = this.avg(days.map((day) => day.sleepHours));
		const sleepRate = Math.round((days.filter((day) => day.sleepHours >= 8).length / Math.max(1, days.length)) * 100);
		const workouts = days.filter((day) => day.exerciseMinutes >= 60).length;
		const exerciseTotal = days.reduce((sum, day) => sum + day.exerciseMinutes, 0);
		const calorieAvg = this.avg(days.map((day) => day.calories));
		const calorieRate = Math.round((days.filter((day) => day.calories > 0 && day.calories <= 1300).length / Math.max(1, days.length)) * 100);
		const moodByPhase = days
			.filter((day) => this.plugin.moodValue(day.moodEmoji) > 0)
			.reduce<Record<string, number[]>>((acc, day) => {
				const key = day.periodPhase.replace(/第\s*\d+\s*天/g, "").trim() || "未记录";
				acc[key] = [...(acc[key] ?? []), this.plugin.moodValue(day.moodEmoji)];
				return acc;
			}, {});
		const best = Object.entries(moodByPhase)
			.map(([phase, values]) => [phase, this.avg(values)] as [string, number])
			.sort((a, b) => b[1] - a[1])[0];
		return [
			`范围：${days[0]?.date ?? ""} 至 ${days[days.length - 1]?.date ?? ""}`,
			`睡眠目标：平均 ${sleepAvg.toFixed(1)} 小时，达标率 ${sleepRate}%`,
			`运动目标：${workouts} 次 >= 60 分钟，累计 ${exerciseTotal} 分钟，${workouts >= 3 ? "已达标" : "未达标"}`,
			`饮食目标：日均 ${Math.round(calorieAvg)} kcal，达标率 ${calorieRate}%`,
			`经期洞察：${best ? `${best[0]} 情绪平均值最高` : `${period.phase}，记录更多情绪后会生成趋势洞察`}`
		].join("\n");
	}

	card(parent: HTMLElement, area: string): HTMLElement {
		return parent.createDiv({ cls: `museum-live-card museum-health-card area-health-${area}` });
	}

	sectionTitle(parent: HTMLElement, title: string): void {
		parent.createEl("h3", { text: title });
	}

	lineChart(parent: HTMLElement, values: number[], reference?: number): void {
		const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		svg.setAttribute("viewBox", "0 0 320 110");
		svg.classList.add("museum-health-svg");
		const max = Math.max(reference ?? 0, 1, ...values);
		if (reference) {
			const y = 100 - (reference / max) * 88;
			const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
			line.setAttribute("x1", "8");
			line.setAttribute("x2", "312");
			line.setAttribute("y1", `${y}`);
			line.setAttribute("y2", `${y}`);
			line.classList.add("reference");
			svg.appendChild(line);
		}
		const points = values.map((value, index) => `${8 + (index * 304) / Math.max(1, values.length - 1)},${100 - (value / max) * 88}`).join(" ");
		const poly = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
		poly.setAttribute("points", points);
		svg.appendChild(poly);
		parent.appendChild(svg);
	}

	barChart(parent: HTMLElement, values: number[]): void {
		const chart = parent.createDiv({ cls: "museum-health-bars" });
		const max = Math.max(1, ...values);
		values.forEach((value) => {
			const bar = chart.createSpan();
			bar.style.height = `${10 + (value / max) * 78}px`;
		});
	}

	phaseClass(phase: string): string {
		if (phase.includes("经期")) return "period";
		if (phase.includes("排卵")) return "ovulation";
		if (phase.includes("黄体")) return "luteal";
		return "neutral";
	}

	avg(values: number[]): number {
		const filtered = values.filter((value) => Number.isFinite(value));
		return filtered.reduce((sum, value) => sum + value, 0) / Math.max(1, filtered.length);
	}
}

class ImagePathModal extends Modal {
	constructor(
		app: App,
		private key: "heroImage" | "studyImage" | "focusImage",
		private plugin: MuseumDeskPlugin
	) {
		super(app);
	}

	onOpen(): void {
		this.contentEl.empty();
		this.contentEl.createEl("h2", { text: "更换卡片图片" });
		new Setting(this.contentEl)
			.setName("Vault 图片路径或 URL")
			.setDesc("留空会使用内置暗色纹理。")
			.addText((text) => {
				text.setValue(this.plugin.settings[this.key]);
				text.onChange((value) => {
					this.plugin.settings[this.key] = value.trim();
				});
			});
		new Setting(this.contentEl).addButton((button) => {
			button.setButtonText("保存").setCta().onClick(async () => {
				await this.plugin.saveSettings();
				this.close();
			});
		});
	}
}

class CardImagePathModal extends Modal {
	constructor(
		app: App,
		private plugin: MuseumDeskPlugin,
		private key: string,
		private title: string
	) {
		super(app);
	}

	onOpen(): void {
		this.contentEl.empty();
		this.contentEl.createEl("h2", { text: this.title });
		new Setting(this.contentEl)
			.setName("Vault 图片路径或 URL")
			.setDesc("建议把图片放进 vault 内，例如：Museum Desk/Assets/health.jpg，然后填这个相对路径。")
			.addText((text) => {
				text.setValue(this.plugin.settings.cardImages[this.key] ?? "");
				text.onChange((value) => {
					this.plugin.settings.cardImages[this.key] = value.trim();
				});
			});
		new Setting(this.contentEl).addButton((button) => {
			button.setButtonText("保存").setCta().onClick(async () => {
				await this.plugin.saveSettings();
				this.close();
			});
		});
	}
}

class FoodEntryModal extends Modal {
	constructor(app: App, private plugin: MuseumDeskPlugin, private afterSave: () => Promise<void>) {
		super(app);
	}

	onOpen(): void {
		this.contentEl.empty();
		this.contentEl.createEl("h2", { text: "添加饮食" });
		const time = this.contentEl.createEl("input", { type: "time" });
		time.value = new Date().toTimeString().slice(0, 5);
		const food = this.contentEl.createEl("input", { type: "text", attr: { placeholder: "食物描述" } });
		const calories = this.contentEl.createEl("input", { type: "number", attr: { placeholder: "千卡" } });
		new Setting(this.contentEl).addButton((button) => {
			button.setButtonText("保存").setCta().onClick(async () => {
				if (!food.value.trim()) return;
				await this.plugin.addFoodEntry(this.plugin.todayKey(), {
					time: time.value || new Date().toTimeString().slice(0, 5),
					food: food.value.trim(),
					calories: Number.parseFloat(calories.value) || 0
				});
				this.close();
				await this.afterSave();
			});
		});
	}
}

class ExerciseEntryModal extends Modal {
	constructor(app: App, private plugin: MuseumDeskPlugin, private afterSave: () => Promise<void>) {
		super(app);
	}

	onOpen(): void {
		this.contentEl.empty();
		this.contentEl.createEl("h2", { text: "添加运动" });
		const type = this.contentEl.createEl("input", { type: "text", attr: { placeholder: "运动类型，例如：快走 / 瑜伽" } });
		const minutes = this.contentEl.createEl("input", { type: "number", attr: { placeholder: "分钟" } });
		const note = this.contentEl.createEl("input", { type: "text", attr: { placeholder: "备注，可选" } });
		new Setting(this.contentEl).addButton((button) => {
			button.setButtonText("保存").setCta().onClick(async () => {
				if (!type.value.trim()) return;
				await this.plugin.addExerciseEntry(this.plugin.todayKey(), {
					type: type.value.trim(),
					minutes: Number.parseFloat(minutes.value) || 0,
					note: note.value.trim()
				});
				this.close();
				await this.afterSave();
			});
		});
	}
}

class WritingProgressModal extends Modal {
	constructor(app: App, private plugin: MuseumDeskPlugin) {
		super(app);
	}

	onOpen(): void {
		this.contentEl.empty();
		this.contentEl.createEl("h2", { text: "更新写作进度" });
		new Setting(this.contentEl)
			.setName("当前字数")
			.addText((text) => {
				text.setValue(`${this.plugin.settings.writingCurrent}`);
				text.onChange((value) => {
					const parsed = Number.parseInt(value, 10);
					if (Number.isFinite(parsed)) this.plugin.settings.writingCurrent = parsed;
				});
			});
		new Setting(this.contentEl)
			.setName("本月目标")
			.addText((text) => {
				text.setValue(`${this.plugin.settings.writingGoal}`);
				text.onChange((value) => {
					const parsed = Number.parseInt(value, 10);
					if (Number.isFinite(parsed) && parsed > 0) this.plugin.settings.writingGoal = parsed;
				});
			});
		new Setting(this.contentEl).addButton((button) => {
			button.setButtonText("保存").setCta().onClick(async () => {
				await this.plugin.saveSettings();
				this.close();
			});
		});
	}
}

class DailyWordsModal extends Modal {
	constructor(app: App, private plugin: MuseumDeskPlugin) {
		super(app);
	}

	async onOpen(): Promise<void> {
		const today = this.plugin.todayKey();
		const words = await this.plugin.getDailyWords(today);
		this.contentEl.empty();
		this.contentEl.createEl("h2", { text: "编辑今日单词" });
		this.contentEl.createEl("p", {
			cls: "museum-source",
			text: `会同步到：${this.plugin.dailyWordsPath(today)}`
		});
		const textarea = this.contentEl.createEl("textarea", {
			cls: "museum-daily-words-editor",
			attr: { placeholder: "每行一个单词或短语，例如：\nserendipity / 意外发现\nliminal / 阈限的" }
		});
		textarea.value = words.join("\n");
		new Setting(this.contentEl).addButton((button) => {
			button.setButtonText("保存").setCta().onClick(async () => {
				await this.plugin.setDailyWords(today, textarea.value.split("\n"));
				this.close();
			});
		});
	}
}

class HabitEditorModal extends Modal {
	constructor(app: App, private plugin: MuseumDeskPlugin) {
		super(app);
	}

		onOpen(): void {
			this.contentEl.empty();
			this.contentEl.createEl("h2", { text: "编辑健康习惯" });
			const wrapper = this.contentEl.createDiv({ cls: "museum-habit-editor" });
			const inputs: HTMLInputElement[] = [];
			const addInput = (value = "") => {
				const row = wrapper.createDiv({ cls: "museum-habit-edit-row" });
				const input = row.createEl("input", {
					type: "text",
					value
				});
				const remove = row.createEl("button", { text: "删除" });
				remove.addEventListener("click", () => {
					input.value = "";
					row.remove();
				});
				inputs.push(input);
				return input;
			};
			this.plugin.settings.habitNames.forEach((habit) => {
				addInput(habit);
			});
			const add = wrapper.createEl("button", { text: "添加习惯" });
			add.addEventListener("click", () => {
				const input = addInput();
				input.focus();
			});

		new Setting(this.contentEl).addButton((button) => {
			button.setButtonText("保存").setCta().onClick(async () => {
				await this.plugin.setHabitNames(inputs.map((input) => input.value));
				this.close();
			});
		});
	}
}

class MuseumDeskSettingTab extends PluginSettingTab {
	plugin: MuseumDeskPlugin;
	private readonly themeSwatches = [
		"#d4c19a",
		"#c6a56b",
		"#8fa67d",
		"#7f9db7",
		"#b48aa8",
		"#c48372",
		"#9d8e7a",
		"#d0b15d"
	];

	constructor(app: App, plugin: MuseumDeskPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();
		containerEl.createEl("h2", { text: "Museum Desk 设置" });

		new Setting(containerEl)
			.setName("打开 Obsidian 时进入首页仪表盘")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.autoOpenHome).onChange(async (value) => {
					this.plugin.settings.autoOpenHome = value;
					await this.plugin.saveSettings();
				})
			);

		new Setting(containerEl)
			.setName("主题色板")
			.setDesc("点击一个预设主题色，仪表盘、图表、边框和链接会自动协调跟随。")
			.addExtraButton((button) => {
				button.setIcon("rotate-ccw");
				button.setTooltip("恢复默认主题色");
				button.onClick(async () => {
					this.plugin.settings.accentColor = DEFAULT_SETTINGS.accentColor;
					await this.plugin.saveSettings();
					this.display();
				});
			});

		const swatches = containerEl.createDiv({ cls: "museum-theme-swatches" });
		this.themeSwatches.forEach((color) => {
			const button = swatches.createEl("button", {
				cls: this.plugin.normalizeHex(this.plugin.settings.accentColor) === this.plugin.normalizeHex(color) ? "is-active" : "",
				attr: {
					type: "button",
					"aria-label": `选择主题色 ${color}`
				}
			});
			button.style.background = color;
			button.addEventListener("click", async () => {
				this.plugin.settings.accentColor = color;
				await this.plugin.saveSettings();
				this.display();
			});
		});

		new Setting(containerEl)
			.setName("自定义主题色")
			.setDesc("如果色板里没有你想要的颜色，可以在这里精确调整。")
			.addColorPicker((picker) =>
				picker.setValue(this.plugin.settings.accentColor).onChange(async (value) => {
					this.plugin.settings.accentColor = value;
					await this.plugin.saveSettings();
					this.display();
				})
			);

		this.addText(containerEl, "今日焦点标题", "heroTitle");
		this.addText(containerEl, "学习追踪标题", "studyTitle");
		this.addText(containerEl, "专注卡标题", "focusTitle");
		this.addText(containerEl, "今日焦点图片", "heroImage");
		this.addText(containerEl, "学习追踪图片", "studyImage");
		this.addText(containerEl, "专注卡图片", "focusImage");
	}

	addText(
		containerEl: HTMLElement,
		name: string,
		key: "heroTitle" | "studyTitle" | "focusTitle" | "heroImage" | "studyImage" | "focusImage"
	): void {
		new Setting(containerEl)
			.setName(name)
			.addText((text) =>
				text.setValue(this.plugin.settings[key]).onChange(async (value) => {
					this.plugin.settings[key] = value;
					await this.plugin.saveSettings();
				})
			);
	}
}
