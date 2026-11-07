import type { Column, DataChangeEvent, Repo } from '#lib/classes/api/DashboardData.ts';
import { DisplayScreen } from './DisplayScreen';
// @ts-ignore: IDE is going insane here, custom loader support seems inconsistent.
import IconGitMerge from '#lib/assets/icons/at-icons_git-merge.svg?d';
// @ts-ignore: IDE is going insane here, custom loader support seems inconsistent.
import IconGitBranch from '#lib/assets/icons/at-icons_git-branch.svg?d';
// @ts-ignore: IDE is going insane here, custom loader support seems inconsistent.
import IconCalendar from '#lib/assets/icons/at-icons_calendar.svg?d';
// @ts-ignore: IDE is going insane here, custom loader support seems inconsistent.
import IconRoadblock from '#lib/assets/icons/at-icons_roadblock.svg?d';
// @ts-ignore: IDE is going insane here, custom loader support seems inconsistent.
import IconHourglass from '#lib/assets/icons/at-icons_hourglass.svg?d';
// @ts-ignore: IDE is going insane here, custom loader support seems inconsistent.
import IconDone from '#lib/assets/icons/at-icons_done.svg?d';

export class DashboardScreen extends DisplayScreen {
  private lastRenderedFooterCount = 0;
  private innerBodyWidth: number = 0;
  private innerBodyHeight: number = 0;
  private static readonly icons = {
    merge: IconGitMerge,
    branch: IconGitBranch,
    calendar: IconCalendar,
    roadblock: IconRoadblock,
    hourglass: IconHourglass,
    done: IconDone,
  };

  private static readonly columnIcons: Record<Column['type'], (typeof this.icons)[keyof typeof this.icons]> = {
    BLOCKED: this.icons.roadblock,
    TODO: this.icons.calendar,
    IN_PROGRESS: this.icons.hourglass,
    DONE: this.icons.done,
  };

  constructor(...args: ConstructorParameters<typeof DisplayScreen>) {
    super(...args);
    this.innerBodyHeight = this.canvas.height - (22 * 2);
    this.innerBodyWidth = this.canvas.width - (22 * 2);
  }

  public static get name(): string {
    return 'Dashboard';
  }

  public static get id(): string {
    return 'dashboard';
  }

  private renderBorders() {
    this.ctx.strokeStyle = DisplayScreen.colors['gray-50'];
    this.ctx.lineWidth = 1;
    // Outer border
    this.ctx.strokeRect(17.5, 17.5, this.canvas.width - (18 * 2), this.canvas.height - (18 * 2));
    // Inner border
    this.ctx.strokeRect(21.5, 21.5, this.canvas.width - (22 * 2), this.canvas.height - (22 * 2));
    // Header
    this.ctx.strokeRect(21.5, 21.5, this.canvas.width - (22 * 2), 36);
  }

  /**
   * Get the height between footers and headers
   */
  private get bodyHeightBesidesFooter() {
    return this.innerBodyHeight - (36 * this.lastRenderedFooterCount) - 36;
  }

  private renderBody() {
    this.registerZone({ name: 'body', swapBetween: [DisplayScreen.colors['gray-50'], DisplayScreen.colors['gray-400']] });
    this.activateZone('body', DisplayScreen.colors['gray-400']);
    // Now actually draw the thing
    this.ctx.save();
    this.ctx.textBaseline = 'alphabetic';
    this.ctx.textAlign = 'center';
    this.ctx.font = DashboardScreen.fonts.header.xl;
    this.ctx.fillStyle = this.getZoneColour('body', DashboardScreen.colors['gray-400']);
    this.ctx.fillText('NOMINAL', 22 + this.innerBodyWidth / 2, 22 + 36 + (this.bodyHeightBesidesFooter / 2));
    this.ctx.save();
  }

  private renderGitFooters() {
    const numberOfRepos = this.dashboardData.git?.repos?.length ?? 0;
    this.lastRenderedFooterCount = numberOfRepos;
    this.dashboardData.git?.repos.forEach((repo, i) => this.renderGitFooter(
      {
        x: 22,
        y: this.height - 22 - (36 * (i + 1)),
      },
      repo,
    ));
    return true;
  }

  private renderPRCounts = (start: { x: number, y: number }, repo: Repo) => {
    this.ctx.save();
    this.registerZone({ name: `git/${repo.name}/pr`, swapBetween: [DisplayScreen.colors['gray-50'], DisplayScreen.colors['gray-400']] });
    this.ctx.textAlign = 'left';
    this.ctx.fillStyle = this.getZoneColour(`git/${repo.name}/pr`, DisplayScreen.colors[repo.openPRs ? 'gray-50' : 'gray-400']);
    this.drawSVGAt(new Path2D(DashboardScreen.icons.merge), start.x + 8, start.y + 8);
    this.ctx.font = `${DisplayScreen.fonts.body.sm}`;
    this.ctx.fillText(repo.openPRs ? `${repo.openPRs} PRs Waiting for Merge` : 'No PRs Waiting Merge', start.x + 8 + 20 + 8, start.y + 8 + 18);
    this.ctx.restore();
  };

  private renderRepoName = (start: { x: number, y: number }, repo: Repo, safeZoneWidth: number) => {
    this.ctx.save();
    this.ctx.font = DisplayScreen.fonts.header.xs;
    this.ctx.fillStyle = DisplayScreen.colors['gray-50'];
    this.ctx.textAlign = 'center';
    this.ctx.fillText(repo.name, start.x + 8 + safeZoneWidth * 1.5, start.y + 8 + 18);
    this.ctx.restore();
  };

  private renderBranchName = (start: { x: number, y: number }, repo: Repo, safeZoneWidth: number) => {
    this.ctx.save();
    this.registerZone({ name: `git/${repo.name}/branch`, swapBetween: [DisplayScreen.colors['gray-50'], DisplayScreen.colors['gray-400']] });
    this.ctx.font = DisplayScreen.fonts.body.sm;
    this.ctx.fillStyle = this.getZoneColour(`git/${repo.name}/branch`, DisplayScreen.colors[['master', 'main'].includes(repo.branch) ? 'gray-400' : 'gray-50']);
    this.ctx.textAlign = 'right';
    this.drawSVGAt(new Path2D(DashboardScreen.icons.branch), this.canvas.width - 50, start.y + 8);
    this.ctx.fillText(repo.branch, start.x + (safeZoneWidth * 3) - 36, start.y + 8 + 18);
    this.ctx.restore();
  };

  private renderColumns = () => {
    this.dashboardData.asana?.cols.forEach((column, columnIndex) => {
      this.ctx.save();
      this.registerZone({ name: `asana/${column}`, swapBetween: [DisplayScreen.colors['gray-50'], DisplayScreen.colors['gray-400']] });
      const { type, tasks } = column;
      const fillColor = this.getZoneColour(`asana/${column}`, tasks ? DisplayScreen.colors['gray-50'] : DisplayScreen.colors['gray-400']);
      const icon = new Path2D(DashboardScreen.columnIcons[type]);
      const startOffset = 34 + (columnIndex * 48);
      const yOffset = 30;
      this.ctx.fillStyle = fillColor;
      this.ctx.font = DisplayScreen.fonts.body.sm;
      this.ctx.textAlign = 'left';
      this.drawSVGAt(icon, startOffset, yOffset);
      this.ctx.textBaseline = 'top';
      this.ctx.fillText(`${tasks}`, startOffset + 24, yOffset);
      this.ctx.restore();
    });
  };

  private renderGitFooter = (start: { x: number, y: number }, repo: Repo) => {
    // Calculate the width of the three zones
    const safeZoneWidth = this.innerBodyWidth / 3;
    this.ctx.fillStyle = DisplayScreen.colors['gray-950'];
    this.ctx.strokeRect(start.x - 0.5, start.y - 0.5, this.innerBodyWidth, 36);
    // And then render the texts
    this.renderPRCounts(start, repo);
    this.renderRepoName(start, repo, safeZoneWidth);
    this.renderBranchName(start, repo, safeZoneWidth);
  };

  private renderClock = () => {
    this.ctx.save();
    const clock = Temporal.Now.plainTimeISO().toString({ smallestUnit: 'minute' });
    this.ctx.fillStyle = DisplayScreen.colors['gray-50'];
    this.ctx.textAlign = 'right';
    this.ctx.textBaseline = 'top';
    this.ctx.font = DisplayScreen.fonts.body.sm;
    this.ctx.fillText(clock, this.canvas.width - 30, 29);
    this.ctx.restore();
  };

  private renderHeader = () => {
    this.renderColumns();
    this.renderClock();
  };

  public render(): void {
    super.render();
    this.ctx.fillStyle = DisplayScreen.colors['gray-950'];
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.renderBorders();
    this.renderHeader();
    this.renderGitFooters();
    this.renderBody();
    // Calculate updates.
  }

  public release(): void {
    // Not much to do here.
  }

  public onDataChange(patch: DataChangeEvent): void {
    const { data, type } = patch;
    switch (type) {
      case 'git/pr_count_change': {
        const { repoName, newPrCount } = data;
        this.activateZone(`git/${repoName}/pr`, DisplayScreen.colors[newPrCount ? 'gray-50' : 'gray-400']);
        break;
      }
      case 'git/switch': {
        const { name, branch } = data;
        this.activateZone(`git/${name}/branch`, DisplayScreen.colors[['main', 'master'].includes(branch) ? 'gray-400' : 'gray-50']);
        break;
      }
      case 'git/remove_repo': {
        const { name } = data;
        this.evictZone(`git /${name}/pr`);
        this.evictZone(`git /${name}/branch`);
        break;
      }
      default:
        break;
    }
  }
}
