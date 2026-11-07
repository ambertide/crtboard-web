import type { ScreenContext } from '#lib/classes/data/ScreenContext.ts';
import type { DashboardData, DataChangeEvent } from '#lib/classes/api/DashboardData.ts';

type ZoneBase = {
  name: string
  /** Colours to swap between */
  swapBetween: string[]

};

type Zone = {
  active: boolean
  /** Colour to settle on */
  settleOn: string
  currentActiveColour: string
  swappedColourNTimes: number
} & ZoneBase;

export abstract class DisplayScreen {
  protected readonly canvas: HTMLCanvasElement;
  protected readonly dashboardData: DashboardData;
  private zones: Record<string, Zone> = {};
  private sctx: ScreenContext;
  protected ctx: CanvasRenderingContext2D;
  protected static readonly colors = {
    'gray-50': '#F9FAFB',
    'gray-400': '#99A1AF',
    'gray-950': '#030712',
  };

  protected static readonly fonts = {
    header: {
      xl: '64px VT323',
      lg: '48px VT323',
      md: '32px VT323',
      sm: '28px VT323',
      xs: '24px VT323',
    },
    body: {
      lg: '28px Handjet Variable',
      md: '24px Handjet Variable',
      sm: '20px Handjet Variable',
    },
  };

  constructor(canvas: HTMLCanvasElement, dashboardData: DashboardData, screenContext: ScreenContext) {
    this.sctx = screenContext;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.dashboardData = dashboardData;
  }

  public static get name() { return ''; };
  public static get id() { return ''; }
  public abstract release(): void;

  /**
   * Draw a specific Path2D svg at a place.
   * @param path Path to draw
   * @param x X coord
   * @param y Y coord
   */
  protected drawSVGAt(path: Path2D, x: number, y: number) {
    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.fill(path);
    this.ctx.restore();
  }

  protected get width() {
    return this.sctx.width;
  }

  protected get height() {
    return this.sctx.height;
  }

  public static get fontStrings() {
    return [
      ...Object.values(DisplayScreen.fonts.body),
      ...Object.values(DisplayScreen.fonts.header),
    ];
  }

  /**
   * @brief Callback to be executed when the rendered data changes
   *
   * @description Callback to be called after an underlying data change
   * occurs, this function is called after the underlying bound data
   * object is changed
   * @param patch Holds the data change event.
   */
  public abstract onDataChange(patch: DataChangeEvent): void;

  /**
   * Register a rectangular zone in the canvas that can be
   * activated to blink.
   */
  protected registerZone = (zone: ZoneBase) => {
    if (this.zones[zone.name]) {
      return false;
    }
    this.zones[zone.name] = {
      ...zone,
      active: false,
      swappedColourNTimes: 0,
      settleOn: zone.swapBetween[0],
      currentActiveColour: zone.swapBetween[0],
    };
  };

  /**
   * Remove a registered zone, if it exists.
   */
  protected evictZone = (name: string) => {
    if (Object.prototype.hasOwnProperty.call(this.zones, name)) {
      delete (this.zones.name);
      return true;
    }
    return false;
  };

  protected activateZone = (name: string, settleOn: string) => {
    const zone = this.zones[name];
    if (zone) {
      zone.settleOn = settleOn;
      zone.swappedColourNTimes = 0;
      zone.active = true;
    }
  };

  /**
   * Get the active's zone's colour.
   * @param name name of the active zone
   * @param fallback fallback colour
   * @returns
   */
  protected getZoneColour = (name: string, fallback: string) => {
    if (this.zones[name] && this.zones[name].active) {
      const { swapBetween, settleOn, swappedColourNTimes, currentActiveColour } = this.zones[name];
      const colourShouldBe = ((Date.now() >> 10) & 0b1) === 1 ? swapBetween[0] : swapBetween[1];
      if (currentActiveColour !== colourShouldBe) {
        this.zones[name].currentActiveColour = colourShouldBe;
        this.zones[name].swappedColourNTimes++;
      }
      else if (settleOn === currentActiveColour && swappedColourNTimes >= 20) {
        this.zones[name].active = false;
        this.zones[name].swappedColourNTimes = 0;
      }
      return colourShouldBe;
    }
    else {
      return fallback;
    }
  };

  public render() {
  };
}
