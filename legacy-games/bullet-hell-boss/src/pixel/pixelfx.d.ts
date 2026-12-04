declare module "*pixelfx/src/core/index.js" {
  export function createFrame(...args: any[]): any;
  export function clearFrame(frame: any): any;
  export function painterFor(frame: any): any;
  export function composite(...args: any[]): any;
  export function hex(color: any): number;
}
