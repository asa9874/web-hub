export interface RoamConfig {
  homeX: number; minX: number; maxX: number; speed: number;
  idleMin: number; idleMax: number; seed?: number;
}

export class NpcRoam {
  readonly config: RoamConfig;
  readonly state: {
    x: number; vx: number; targetX: number; facing: 1 | -1;
    action: 'idle' | 'walk'; animationTime: number; talking: boolean;
  };
  private wait = 2.2;
  private randomState: number;

  constructor(config: RoamConfig) {
    this.config = config;
    this.state = {x:config.homeX,vx:0,targetX:config.homeX,facing:1,action:'idle',animationTime:0,talking:false};
    this.randomState = config.seed ?? 0x5e01;
  }

  private random(): number {
    this.randomState = (Math.imul(this.randomState,1664525)+1013904223)>>>0;
    return this.randomState / 0x100000000;
  }

  private rest(): void {
    this.state.action = 'idle'; this.state.vx = 0; this.state.animationTime = 0;
    this.state.targetX = this.state.x;
    this.wait = this.config.idleMin + this.random()*(this.config.idleMax-this.config.idleMin);
  }

  step(delta: number, talking = false, playerX = this.state.x): void {
    const dt = Math.max(0,Math.min(delta,.05)), s = this.state;
    if (talking !== s.talking) { this.rest(); s.talking = talking; }
    if (talking) {
      if (Math.abs(playerX-s.x)>8) s.facing = playerX>s.x?1:-1;
      s.animationTime += dt;
      return;
    }
    if (s.action === 'idle') {
      s.animationTime += dt; this.wait -= dt;
      if (this.wait > 0) return;
      // Choose a real step across the home area, avoiding tiny repeated shuffles.
      const right = s.x <= this.config.homeX;
      const edge = right ? this.config.maxX : this.config.minX;
      s.targetX = this.config.homeX+(edge-this.config.homeX)*(.6+this.random()*.4);
      if (Math.abs(s.targetX-s.x)<8) { this.rest(); return; }
      s.facing = s.targetX>s.x?1:-1; s.action = 'walk'; s.animationTime = 0;
      return;
    }
    const remaining = Math.abs(s.targetX-s.x), acceleration = 180;
    const speed = Math.min(this.config.speed,Math.sqrt(2*acceleration*remaining));
    const current = Math.abs(s.vx);
    const next = current<speed?Math.min(speed,current+acceleration*dt):Math.max(speed,current-acceleration*dt);
    const distance = Math.min(remaining,next*dt);
    s.x = Math.max(this.config.minX,Math.min(this.config.maxX,s.x+s.facing*distance));
    s.vx = s.facing*next;
    // Distance, rather than wall-clock time, drives feet during starts and braking.
    s.animationTime += distance/this.config.speed;
    if (remaining-distance<.05) { s.x=s.targetX; this.rest(); }
  }
}
