// Shared type definitions for UI Chatter Extension

// Connection state types
export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';
export type PermissionMode = 'plan' | 'bypassPermissions' | 'acceptEdits';
export type EditorType = 'vscode' | 'cursor' | 'webstorm' | 'sublime' | 'vim';

// Tab connection state
export interface TabConnection {
  ws: WebSocket;
  sessionId: string | null;
  sdkSessionId: string | null;
  reconnectTimer: ReturnType<typeof setTimeout> | null;
  pageUrl: string;
  status: ConnectionStatus;
}

// Element capture types
export interface AncestorInfo {
  tagName: string;
  id: string | undefined;
  classList: string[];
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ElementInfo {
  tagName: string;
  id: string | undefined;
  classList: string[];
  textContent: string;
  attributes: Record<string, string>;
  boundingBox: BoundingBox;
  xpath: string;
  cssSelector: string;
}

export interface PageInfo {
  url: string;
  title: string;
}

export interface CapturedElement {
  element: ElementInfo;
  ancestors: AncestorInfo[];
  page: PageInfo;
}

// WebSocket message types (from server)
export interface HandshakeMessage {
  type: 'handshake';
  permission_mode: PermissionMode;
  page_url: string;
  tab_id: string;
}

export interface HandshakeAckMessage {
  type: 'handshake_ack';
  session_id: string | null;
  sdk_session_id?: string | null;
  resumed?: boolean;
}

export interface PingMessage {
  type: 'ping';
}

export interface PongMessage {
  type: 'pong';
}

export interface ResponseChunkMessage {
  type: 'response_chunk';
  content: string;
  done?: boolean;
  [key: string]: unknown;
}

export interface ThinkingMessage {
  type: 'thinking';
  content: string;
  signature?: string;
  done: boolean;
}

export interface StreamControlMessage {
  type: 'stream_control';
  action: 'started' | 'completed' | 'cancelled';
  stream_id?: string;
  metadata?: unknown;
}

export interface PermissionRequestMessage {
  type: 'permission_request';
  request_id: string;
  tool_name: string;
  input_data: unknown;
  timeout_seconds?: number;
}

export interface AskUserQuestionMessage {
  type: 'ask_user_question';
  questions: Array<{
    question: string;
    header: string;
    options: Array<{ label: string; description: string }>;
    multiSelect: boolean;
  }>;
  timeout_seconds?: number;
}

export interface ToolActivityMessage {
  type: 'tool_activity';
  tool_id: string;
  tool_name: string;
  status: string;
  input_summary?: string;
  input?: Record<string, unknown>;  // Full input data for expansion
  output_summary?: string;
  output?: unknown;  // Full output data for expansion
  duration_ms?: number;
  duration?: number;
  timestamp?: number;
}

export interface StatusMessage {
  type: 'status';
  status: string;
  detail?: string;
}

export interface ErrorMessage {
  type: 'error';
  message: string;
}

export interface SessionClearedMessage {
  type: 'session_cleared';
  sdk_session_id: string;
  message?: string;
}

export type ServerMessage =
  | HandshakeAckMessage
  | PingMessage
  | ResponseChunkMessage
  | ThinkingMessage
  | StreamControlMessage
  | PermissionRequestMessage
  | AskUserQuestionMessage
  | ToolActivityMessage
  | StatusMessage
  | ErrorMessage
  | SessionClearedMessage;

export type ClientMessage =
  | HandshakeMessage
  | PongMessage
  | ChatMessage
  | CancelRequestMessage
  | PermissionResponseMessage
  | UserAnswersMessage;

// Client message types (to server)
export interface ChatMessage {
  type: 'chat';
  message: string;
  selected_text?: string | null;
  element_context?: unknown;
}

export interface CancelRequestMessage {
  type: 'cancel_request';
}

export interface PermissionResponseMessage {
  type: 'permission_response';
  request_id: string;
  approved: boolean;
}

export interface UserAnswersMessage {
  type: 'user_answers';
  answers: Record<string, string>;
}

// Chrome runtime message types
export interface SendChatRuntimeMessage {
  type: 'send_chat';
  message: string;
  selectedText?: string | null;
  elementContext?: CapturedElement | null;
}

export interface CancelRequestRuntimeMessage {
  type: 'cancel_request';
}

export interface PermissionResponseRuntimeMessage {
  type: 'permission_response';
  request_id: string;
  approved: boolean;
}

export interface UserAnswersRuntimeMessage {
  type: 'user_answers';
  answers: Record<string, string>;
}

export interface OpenFileRuntimeMessage {
  type: 'open_file';
  filePath: string;
  lineStart?: number;
}

export interface ToggleClickModeRuntimeMessage {
  type: 'toggle_click_mode';
}

export interface RegisterTabSessionRuntimeMessage {
  type: 'register_tab_session';
  tabId: number;
  sessionId: string;
  sdkSessionId: string | null;
  pageUrl: string;
}

export interface UpdateSdkSessionIdRuntimeMessage {
  type: 'update_sdk_session_id';
  tabId: number;
  sdkSessionId: string;
}

export interface ConnectionStatusRuntimeMessage {
  type: 'connection_status';
  status: ConnectionStatus;
  tabId: number;
}

export interface ServerMessageRuntimeMessage {
  type: 'server_message';
  message: ServerMessage;
  tabId: number;
}

export interface TabSwitchedRuntimeMessage {
  type: 'tab_switched';
  tabId: number;
  pageUrl?: string;
  connection: TabConnection | null;
}

export interface ConnectTabRuntimeMessage {
  type: 'connect_tab';
  tabId: number;
  pageUrl: string;
}

export interface DisconnectTabRuntimeMessage {
  type: 'disconnect_tab';
  tabId: number;
}

export interface ElementSelectedRuntimeMessage {
  type: 'element_selected';
  context: CapturedElement;
}

export interface ClearSessionRuntimeMessage {
  type: 'clear_session';
}

export interface PermissionModeChangedRuntimeMessage {
  type: 'permission_mode_changed';
  mode: PermissionMode;
}

export interface RetryWithPermissionRuntimeMessage {
  type: 'retry_with_permission';
}

export interface CancelPermissionRequestRuntimeMessage {
  type: 'cancel_permission_request';
}

export interface GetConnectionStatusRuntimeMessage {
  type: 'get_connection_status';
}

export interface GetTabConnectionRuntimeMessage {
  type: 'get_tab_connection';
  tabId?: number;
}

export interface GetSessionIdRuntimeMessage {
  type: 'get_session_id';
}

export interface GetSessionsRuntimeMessage {
  type: 'get_sessions';
}

export interface SwitchSessionRuntimeMessage {
  type: 'switch_session';
  sessionId: string;
}

export interface DeleteSessionRuntimeMessage {
  type: 'delete_session';
  sessionId: string;
}

export interface OpenFileActionMessage {
  action: 'openFile';
  filePath: string;
  lineStart?: number;
}

export type RuntimeMessage =
  | SendChatRuntimeMessage
  | CancelRequestRuntimeMessage
  | PermissionResponseRuntimeMessage
  | UserAnswersRuntimeMessage
  | OpenFileRuntimeMessage
  | ToggleClickModeRuntimeMessage
  | RegisterTabSessionRuntimeMessage
  | UpdateSdkSessionIdRuntimeMessage
  | ConnectionStatusRuntimeMessage
  | ServerMessageRuntimeMessage
  | TabSwitchedRuntimeMessage
  | ConnectTabRuntimeMessage
  | DisconnectTabRuntimeMessage
  | ElementSelectedRuntimeMessage
  | ClearSessionRuntimeMessage
  | PermissionModeChangedRuntimeMessage
  | RetryWithPermissionRuntimeMessage
  | CancelPermissionRequestRuntimeMessage
  | GetConnectionStatusRuntimeMessage
  | GetTabConnectionRuntimeMessage
  | GetSessionIdRuntimeMessage
  | GetSessionsRuntimeMessage
  | SwitchSessionRuntimeMessage
  | DeleteSessionRuntimeMessage
  | OpenFileActionMessage;

// Background to Sidepanel message types
export interface ConnectionStatusBackgroundMessage {
  type: 'connection_status';
  status: ConnectionStatus;
  tabId: number;
}

export interface ElementCapturedBackgroundMessage {
  type: 'element_captured';
  context: CapturedElement;
}

export interface ServerMessageBackgroundMessage {
  type: 'server_message';
  message: ServerMessage;
}

export interface TabSwitchedBackgroundMessage {
  type: 'tab_switched';
  tabId: number;
  sessionId: string | null;
  sdkSessionId: string | null;
}

export interface TabUrlChangedBackgroundMessage {
  type: 'tab_url_changed';
  tabId: number;
  pageUrl: string;
}

export type BackgroundToSidepanelMessage =
  | ConnectionStatusBackgroundMessage
  | ElementCapturedBackgroundMessage
  | ServerMessageBackgroundMessage
  | TabSwitchedBackgroundMessage
  | TabUrlChangedBackgroundMessage;

// Editor protocol builder function type
export type EditorProtocolBuilder = (filePath: string, lineStart?: number) => string;

// Settings
export interface Settings {
  preferredEditor?: EditorType;
  maxFilesDisplayed?: number;
  projectPath?: string;
  permissionMode?: PermissionMode;
}

// Input History types
export interface InputHistoryEntry {
  message: string;
  timestamp: number;
}

export interface TabInputHistory {
  entries: InputHistoryEntry[];
  maxSize: number;
  currentPosition: number;  // -1 = not navigating, 0+ = history position
  draftMessage: string;      // Preserve current input when navigating
}

// Command Completion types
export interface CommandSuggestion {
  command: string;
  description?: string;
}

export interface CommandCompletionResponse {
  commands: CommandSuggestion[];
}

// Chat History types
export interface BackendMessage {
  role: 'user' | 'assistant' | 'system';
  content: string | Array<{type: string, text: string}>;
  uuid?: string;
  timestamp?: number;
}

export interface ChatHistoryResponse {
  messages: BackendMessage[];
  session_id?: string;
}

// Type Guards and Validation Functions

// Validate PermissionMode
export function isValidPermissionMode(value: unknown): value is PermissionMode {
  return value === 'plan' || value === 'bypassPermissions' || value === 'acceptEdits';
}

// Validate EditorType
export function isValidEditorType(value: unknown): value is EditorType {
  return (
    value === 'vscode' ||
    value === 'cursor' ||
    value === 'webstorm' ||
    value === 'sublime' ||
    value === 'vim'
  );
}

// DOM element type guards
export function isHTMLElement(node: unknown): node is HTMLElement {
  return node instanceof HTMLElement;
}

export function isElement(node: unknown): node is Element {
  return node instanceof Element;
}
