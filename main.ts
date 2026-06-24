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
const DASHBOARD_TITLE = "首页仪表盘";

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
	}

	applySettings(): void {
		const root = document.body;
		root.classList.add("museum-desk-enabled");
		root.style.setProperty("--museum-accent", this.settings.accentColor);
		root.style.setProperty("--museum-border", this.settings.borderColor);
		root.style.setProperty("--museum-card-opacity", `${this.settings.cardOpacity}`);
		root.style.setProperty("--museum-blur-strength", `${this.settings.blurStrength}px`);
		root.style.setProperty("--museum-texture-strength", `${this.settings.textureStrength}`);
		root.style.setProperty("--museum-overlay-strength", `${this.settings.overlayStrength}`);
		this.setImageVar("--museum-hero-image", this.settings.heroImage);
		this.setImageVar("--museum-study-image", this.settings.studyImage);
		this.setImageVar("--museum-focus-image", this.settings.focusImage);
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
		const now = new Date();
		card.createEl("div", {
			cls: "museum-large-date",
			text: `${now.getMonth() + 1}月${now.getDate()}日  星期${"日一二三四五六"[now.getDay()]}`
		});
		card.createEl("div", { cls: "museum-clock", text: this.formatClock(now) });
		const switches = card.createDiv({ cls: "museum-segments" });
		["日", "周", "月", "年"].forEach((label, index) => {
			switches.createEl("button", {
				cls: index === 0 ? "is-active" : "",
				text: label
			});
		});
		card.createEl("blockquote", {
			text: "真正的自由，是专注自己的热爱并把它做到极致。"
		});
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
			["smile", "情绪记录", "心情 · 复盘 · 调节", "Museum Desk/Pages/60 Mood Room"],
			["heart-pulse", "健康追踪", "运动 · 睡眠 · 饮食", "Museum Desk/Pages/70 Health Ledger"]
		];
		for (const [icon, title, note, path] of items) {
			const button = nav.createEl("button", { cls: "museum-space-button" });
			button.createSpan({ cls: `museum-lucide lucide-${icon}` });
			const label = button.createSpan();
				label.createEl("strong", { text: title });
				label.createEl("small", { text: note });
				button.addEventListener("click", () => {
					if (["英语学习", "知识库", "随手记"].includes(title)) {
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
			const counts = await this.plugin.moodCounts(this.pastSevenDays());
			this.barChart(card, counts);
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
			const counts = await this.plugin.taskCompletionCounts(this.pastSevenDays());
			this.lineChart(card, counts);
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
		if (clock) clock.setText(this.formatClock(new Date()));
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
			.setName("强调色")
			.addColorPicker((picker) =>
				picker.setValue(this.plugin.settings.accentColor).onChange(async (value) => {
					this.plugin.settings.accentColor = value;
					await this.plugin.saveSettings();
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
