"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { AuthStatus, CalendarEvent } from "@/lib/types";
import { useMeetingAlerts } from "@/hooks/useMeetingAlerts";
import { usePersistedNumber } from "@/hooks/usePersistedNumber";
import { MeetingBanner } from "./MeetingBanner";
import { SlackPane } from "./SlackPane";
import {
  GmailPane,
  type FocusMailRequest,
  type GmailInboxCounts,
} from "./GmailPane";
import { CalendarPane } from "./CalendarPane";
import { ScratchPadPane } from "./ScratchPadPane";
import { StatusPane } from "./StatusPane";
import { TodoPane } from "./TodoPane";
import { QuickLinksPane } from "./QuickLinksPane";
import { ToolsPane } from "./ToolsPane";
import { ResizeHandle } from "./ResizeHandle";

type Tab =
  | "scratch"
  | "slack"
  | "calendar"
  | "gmail"
  | "status"
  | "todo"
  | "links"
  | "tools";

const MIN_THIRD = 18;
const MAX_THIRD = 50;
const MIN_LEFT = 35;
const MAX_LEFT = 75;
const MIN_ROW = 28;
const MAX_ROW = 72;

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function CommsPanel() {
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [mobileTab, setMobileTab] = useState<Tab>("slack");
  const [focusMail, setFocusMail] = useState<FocusMailRequest | null>(null);
  const [mailCounts, setMailCounts] = useState<GmailInboxCounts | null>(null);
  const [todoCount, setTodoCount] = useState(0);
  const focusNonce = useRef(0);
  const onEvents = useCallback((list: CalendarEvent[]) => setEvents(list), []);
  const onInboxCounts = useCallback(
    (counts: GmailInboxCounts | null) => setMailCounts(counts),
    [],
  );
  const onTodoCount = useCallback((count: number) => setTodoCount(count), []);

  const openEmailFromTodo = useCallback(
    (ref: { messageId: string; threadId: string }) => {
      focusNonce.current += 1;
      setFocusMail({
        messageId: ref.messageId,
        threadId: ref.threadId,
        nonce: focusNonce.current,
      });
      setMobileTab("gmail");
    },
    [],
  );

  const stackRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const topLeftRef = useRef<HTMLElement>(null);
  const bottomLeftRef = useRef<HTMLElement>(null);

  const [leftPct, setLeftPct] = usePersistedNumber("comms-hub-col-left", 58);
  const [scratchPct, setScratchPct] = usePersistedNumber(
    "comms-hub-col-scratch-top",
    30,
  );
  const [slackPct, setSlackPct] = usePersistedNumber(
    "comms-hub-col-slack-top",
    35,
  );
  const [statusPct, setStatusPct] = usePersistedNumber(
    "comms-hub-col-status-v2",
    30,
  );
  const [todoPct, setTodoPct] = usePersistedNumber("comms-hub-col-todo", 35);
  const [leftTopPct, setLeftTopPct] = usePersistedNumber(
    "comms-hub-row-left-top",
    55,
  );

  const scratchShare = clamp(scratchPct, MIN_THIRD, MAX_THIRD);
  const slackShare = clamp(
    Math.min(slackPct, 100 - MIN_THIRD - scratchShare),
    MIN_THIRD,
    MAX_THIRD,
  );
  const calendarPct = Math.max(MIN_THIRD, 100 - scratchShare - slackShare);
  const statusShare = clamp(statusPct, MIN_THIRD, MAX_THIRD);
  const todoShare = clamp(
    Math.min(todoPct, 100 - MIN_THIRD - statusShare),
    MIN_THIRD,
    MAX_THIRD,
  );
  const linksPct = Math.max(MIN_THIRD, 100 - statusShare - todoShare);
  const gmailPct = Math.max(100 - MAX_LEFT, 100 - leftPct);

  const googleOn = Boolean(status?.google);
  const { permission, requestPermission, alerts, dismiss } = useMeetingAlerts(
    events,
    googleOn,
  );

  useEffect(() => {
    fetch("/api/auth/status")
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => setStatus({ google: false, slack: false, demo: true }));
  }, []);

  const dragLeftGmail = useCallback(
    (deltaPx: number) => {
      const width = stackRef.current?.clientWidth || 1;
      const deltaPct = (deltaPx / width) * 100;
      setLeftPct((prev) => clamp(prev + deltaPct, MIN_LEFT, MAX_LEFT));
    },
    [setLeftPct],
  );

  const dragScratchSlack = useCallback(
    (deltaPx: number) => {
      const width = topLeftRef.current?.clientWidth || 1;
      const deltaPct = (deltaPx / width) * 100;
      setScratchPct((prev) => {
        let next = clamp(prev + deltaPct, MIN_THIRD, MAX_THIRD);
        if (next + slackPct > 100 - MIN_THIRD) {
          next = 100 - MIN_THIRD - slackPct;
        }
        return next;
      });
    },
    [setScratchPct, slackPct],
  );

  const dragSlackCalendar = useCallback(
    (deltaPx: number) => {
      const width = topLeftRef.current?.clientWidth || 1;
      const deltaPct = (deltaPx / width) * 100;
      setSlackPct((prev) => {
        let next = clamp(prev + deltaPct, MIN_THIRD, MAX_THIRD);
        if (scratchPct + next > 100 - MIN_THIRD) {
          next = 100 - MIN_THIRD - scratchPct;
        }
        return next;
      });
    },
    [setSlackPct, scratchPct],
  );

  const dragStatusTodo = useCallback(
    (deltaPx: number) => {
      const width = bottomLeftRef.current?.clientWidth || 1;
      const deltaPct = (deltaPx / width) * 100;
      setStatusPct((prev) => {
        let next = clamp(prev + deltaPct, MIN_THIRD, MAX_THIRD);
        if (next + todoPct > 100 - MIN_THIRD) {
          next = 100 - MIN_THIRD - todoPct;
        }
        return next;
      });
    },
    [setStatusPct, todoPct],
  );

  const dragTodoLinks = useCallback(
    (deltaPx: number) => {
      const width = bottomLeftRef.current?.clientWidth || 1;
      const deltaPct = (deltaPx / width) * 100;
      setTodoPct((prev) => {
        let next = clamp(prev + deltaPct, MIN_THIRD, MAX_THIRD);
        if (statusPct + next > 100 - MIN_THIRD) {
          next = 100 - MIN_THIRD - statusPct;
        }
        return next;
      });
    },
    [setTodoPct, statusPct],
  );

  const dragLeftRows = useCallback(
    (deltaPx: number) => {
      const height = leftRef.current?.clientHeight || 1;
      const deltaPct = (deltaPx / height) * 100;
      setLeftTopPct((prev) => clamp(prev + deltaPct, MIN_ROW, MAX_ROW));
    },
    [setLeftTopPct],
  );

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand-block">
          <p className="brand">Comms Hub</p>
          <p className="tagline">
            Scratch, Slack, Calendar, Gmail, Status, To Do, Links &amp; Tools
          </p>
        </div>
        <div className="top-actions">
          {status?.demo && <span className="pill">Demo mode</span>}
          {!status?.slack && (
            <a className="btn-ghost" href="/api/auth/slack">
              Connect Slack
            </a>
          )}
          {!status?.google && (
            <a className="btn-ghost" href="/api/auth/google">
              Connect Google
            </a>
          )}
          {(status?.slack || status?.google) && !status?.demo && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() =>
                fetch("/api/auth/logout", { method: "POST" }).then(() =>
                  window.location.reload(),
                )
              }
            >
              Disconnect
            </button>
          )}
        </div>
      </header>

      <MeetingBanner
        alerts={alerts}
        permission={permission}
        onEnable={requestPermission}
        onDismiss={dismiss}
      />

      <nav className="mobile-tabs" aria-label="Panels">
        {(
          [
            ["scratch", "Scratch"],
            ["slack", "Slack"],
            ["calendar", "Calendar"],
            ["gmail", "Gmail"],
            ["status", "Status"],
            ["todo", "To Do"],
            ["links", "Links"],
            ["tools", "Tools"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={mobileTab === id ? "tab active" : "tab"}
            onClick={() => setMobileTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <div
        className="workspace-stack"
        ref={stackRef}
        style={
          {
            "--col-left": `${leftPct}%`,
            "--col-gmail": `${gmailPct}%`,
          } as CSSProperties
        }
      >
        <div
          className="workspace-left"
          ref={leftRef}
          style={
            {
              "--row-left-top": `${leftTopPct}%`,
            } as CSSProperties
          }
        >
          <main
            className="workspace workspace-left-top"
            ref={topLeftRef}
            style={
              {
                "--col-scratch": `${scratchShare}%`,
                "--col-slack": `${slackShare}%`,
                "--col-calendar": `${calendarPct}%`,
              } as CSSProperties
            }
          >
            <section
              className={
                mobileTab === "scratch"
                  ? "pane pane-scratch show"
                  : "pane pane-scratch"
              }
            >
              <header className="pane-head">
                <h2>Scratch pad</h2>
                <span className="dot on" />
              </header>
              <ScratchPadPane />
            </section>

            <ResizeHandle
              orientation="vertical"
              label="Resize Scratch and Slack"
              onDrag={dragScratchSlack}
            />

            <section
              className={
                mobileTab === "slack"
                  ? "pane pane-slack show"
                  : "pane pane-slack"
              }
            >
              <header className="pane-head">
                <h2>Slack</h2>
                <span className={status?.slack ? "dot on" : "dot"} />
              </header>
              <SlackPane connected={Boolean(status?.slack)} />
            </section>

            <ResizeHandle
              orientation="vertical"
              label="Resize Slack and Calendar"
              onDrag={dragSlackCalendar}
            />

            <section
              className={
                mobileTab === "calendar"
                  ? "pane pane-calendar show"
                  : "pane pane-calendar"
              }
            >
              <header className="pane-head">
                <h2>Calendar</h2>
                <span className={status?.google ? "dot on" : "dot"} />
              </header>
              <CalendarPane
                connected={Boolean(status?.google)}
                onEvents={onEvents}
              />
            </section>
          </main>

          <ResizeHandle
            orientation="horizontal"
            label="Resize upper and lower left panels"
            onDrag={dragLeftRows}
          />

          <main
            className="workspace workspace-left-bottom"
            ref={bottomLeftRef}
            style={
              {
                "--col-status": `${statusShare}%`,
                "--col-todo": `${todoShare}%`,
                "--col-links": `${Math.max(18, linksPct - 10)}%`,
                "--col-tools": `22%`,
              } as CSSProperties
            }
          >
            <section
              className={
                mobileTab === "status"
                  ? "pane pane-status show"
                  : "pane pane-status"
              }
            >
              <header className="pane-head">
                <h2>Status</h2>
                <span className="dot on" />
              </header>
              <StatusPane />
            </section>

            <ResizeHandle
              orientation="vertical"
              label="Resize Status and To Do"
              onDrag={dragStatusTodo}
            />

            <section
              className={
                mobileTab === "todo" ? "pane pane-todo show" : "pane pane-todo"
              }
            >
              <header className="pane-head">
                <h2 className="pane-head-title">
                  To Do
                  <span className="pane-head-meta muted">
                    {todoCount} open
                  </span>
                </h2>
                <span className={status?.google ? "dot on" : "dot"} />
              </header>
              <TodoPane
                connected={Boolean(status?.google)}
                onOpenEmail={openEmailFromTodo}
                onOpenCount={onTodoCount}
              />
            </section>

            <ResizeHandle
              orientation="vertical"
              label="Resize To Do and Quick Links"
              onDrag={dragTodoLinks}
            />

            <section
              className={
                mobileTab === "links"
                  ? "pane pane-links show"
                  : "pane pane-links"
              }
            >
              <header className="pane-head">
                <h2>Quick links</h2>
                <span className="dot on" />
              </header>
              <QuickLinksPane />
            </section>

            <ResizeHandle
              orientation="vertical"
              label="Resize Quick Links and Tools"
              onDrag={() => {}}
            />

            <section
              className={
                mobileTab === "tools"
                  ? "pane pane-tools show"
                  : "pane pane-tools"
              }
            >
              <header className="pane-head">
                <h2>Tools</h2>
                <span className="dot on" />
              </header>
              <ToolsPane />
            </section>
          </main>
        </div>

        <ResizeHandle
          orientation="vertical"
          label="Resize left panels and Gmail"
          onDrag={dragLeftGmail}
        />

        <section
          className={
            mobileTab === "gmail" ? "pane pane-gmail show" : "pane pane-gmail"
          }
        >
          <header className="pane-head">
            <h2 className="pane-head-title">
              Gmail
              {mailCounts && (
                <span className="pane-head-meta muted">
                  {mailCounts.unread} unread · {mailCounts.total} total
                </span>
              )}
            </h2>
            <span className={status?.google ? "dot on" : "dot"} />
          </header>
          <GmailPane
            connected={Boolean(status?.google)}
            focusRequest={focusMail}
            onInboxCounts={onInboxCounts}
          />
        </section>
      </div>
    </div>
  );
}
