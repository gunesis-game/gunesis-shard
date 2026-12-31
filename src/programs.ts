import type { ChildProcesses } from '../config/child-processes.ts';

/**
 * Every program that may run because of this app, also what its programs start themselves. The launcher ends any other.
 * Whoever reviews the app looks here first. Add the ones in packages, such as 'package:@example/compiler/'.
 */
export interface Programs extends ChildProcesses<
  | 'folder:Work/candidates/*/files/*.exe' // what the app has built, while it is tested
  | 'folder:Work/releases/*/files/*.exe'   // and afterwards
> {}
