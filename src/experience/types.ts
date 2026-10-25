import type { Photo } from "../content";
export type Vec3 = [number, number, number];
export type Frame = {
  id: string;
  position: Vec3;
  rotation: Vec3;
  width: number;
  height: number;
  photoSrc?: string;
  photo?: Photo;
  future?: boolean;
  label?: string;
  subtitle?: string;
};
export type Room = {
  id: string;
  center: Vec3;
  camera?: Vec3;
  frames: Frame[];
  panorama?: string;
};
export type Layout = {
  rooms: Room[];
  screen: Frame;
  finalFrame: Frame;
  panoramas: Record<string, string>;
  model?: string;
};
export type Input = {
  yaw: number;
  pitch: number;
  forward: number;
  strafe: number;
  turn: number;
  blocked: boolean;
};
export type Command = {
  id: number;
  room: number;
  position: Vec3;
  lookAt?: Vec3;
  duration: number;
};
export const roomIds = [
  "hall",
  "room0",
  "room1",
  "room2",
  "room3",
  "theater",
  "future",
];
export const roomNames = [
  "The Grand Hall",
  "Where it all began",
  "The little things",
  "Through every season",
  "Still, it is you",
  "Our private cinema",
  "The unwritten chapter",
];
export const roomYears = [
  "WELCOME",
  "2022 — 2023",
  "2024",
  "2025",
  "2026",
  "THE FILM",
  "FOREVER",
];
export const centers: Vec3[] = [2, -16, -32, -48, -64, -82, -100].map((z) => [
  0,
  1.7,
  z,
]);
