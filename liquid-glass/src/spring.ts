/** 二阶阻尼弹簧：x'' + 2ζωx' + ω²(x - target) = 0，逐帧解析求解。 */
const MAX_DT = 0.1;
const REST_DISPLACEMENT = 1e-3;
const REST_VELOCITY = 1e-2;

export class Spring {
  value: number;
  velocity = 0;
  target: number;

  private readonly omega: number;
  private readonly zeta: number;

  constructor(value: number, frequency = 20, dampingRatio = 0.76) {
    this.value = value;
    this.target = value;
    this.omega = frequency > 0 ? frequency : 0;
    this.zeta = dampingRatio > 0 ? dampingRatio : 0;
  }

  snap(value: number): void {
    this.value = value;
    this.target = value;
    this.velocity = 0;
  }

  /** dt 为秒；返回是否仍在运动。 */
  step(dt: number): boolean {
    if (this.omega <= 0) {
      this.value = this.target;
      this.velocity = 0;
      return false;
    }
    if (!(dt > 0)) return !this.settled();
    if (this.settled()) return false;

    this.integrate(Math.min(dt, MAX_DT));
    return !this.settled();
  }

  /** 位移与速度足够小时精确停靠到 target。 */
  private settled(): boolean {
    if (
      Math.abs(this.value - this.target) < REST_DISPLACEMENT &&
      Math.abs(this.velocity) < REST_VELOCITY
    ) {
      this.value = this.target;
      this.velocity = 0;
      return true;
    }
    return false;
  }

  private integrate(h: number): void {
    const x = this.value - this.target;
    const v = this.velocity;
    const w = this.omega;
    const a = this.zeta * w;
    const k = w * w;
    const discriminant = k - a * a;
    const e = Math.exp(-a * h);
    let nx: number;
    let nv: number;
    if (Math.abs(discriminant) <= 1e-12) {
      const p = v + a * x;
      nx = e * (x + p * h);
      nv = e * (v - (k * x + a * v) * h);
    } else if (discriminant > 0) {
      const wd = Math.sqrt(discriminant);
      const c = Math.cos(wd * h);
      const s = Math.sin(wd * h);
      nx = e * (x * c + ((v + a * x) / wd) * s);
      nv = e * (v * c - ((k * x + a * v) / wd) * s);
    } else {
      const wh = Math.sqrt(-discriminant);
      const c = Math.cosh(wh * h);
      const s = Math.sinh(wh * h);
      nx = e * (x * c + ((v + a * x) / wh) * s);
      nv = e * (v * c - ((k * x + a * v) / wh) * s);
    }
    this.value = nx + this.target;
    this.velocity = nv;
  }
}
