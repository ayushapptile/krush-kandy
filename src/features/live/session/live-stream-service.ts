import ZegoExpressEngine, {
  ZegoPlayerConfig,
  ZegoRoomConfig,
  ZegoScenario,
  ZegoUpdateType,
  ZegoUser,
  ZegoView,
} from 'zego-express-engine-reactnative';

import type {
  CommentSource,
  LiveComment,
  LiveEvent,
  LiveEventListener,
} from '@/features/live/session/live-events';
import { captureError } from '@/lib/log';

/** Apptile's own Zego application. Tenants on live-selling.apptile.io all use this one. */
const ZEGO_APP_ID = 361108744;

type JoinParams = {
  streamingId: string;
  roomId: string;
  /** From the stream record; the service switches to it when a cohost mix goes live. */
  mixedStreamId: string | null;
  viewerId: string;
  viewerName: string;
  token: string;
};

/**
 * Sole owner of the Zego engine.
 *
 * Why a module singleton rather than per-screen state: the engine *is* a process-wide singleton,
 * and the previous implementation created and destroyed it on every mount. That produced the
 * re-login churn its own comments blame for an Android NetworkCallback leak, and forced session
 * state into globals to survive remounts. Here the engine is created once, rooms are joined and
 * left, and the render target is rebindable — which is also what a mini-player or PIP needs
 * later, without touching this file's callers.
 */
class LiveStreamService {
  private engineReady = false;
  /** Shared while an engine is being created, so concurrent callers do not create two. */
  private creating: Promise<void> | null = null;
  /** Serialises join/leave: an un-awaited leave from an effect cleanup could otherwise log out
   *  the room a new join had just entered. */
  private queue: Promise<unknown> = Promise.resolve();
  private listeners = new Set<LiveEventListener>();
  private joined: JoinParams | null = null;
  /** The stream id currently handed to the engine: raw, or the mixed id during a cohost. */
  private playingStreamId: string | null = null;
  private boundTag: number | null = null;
  /** Which view the engine is actually rendering into, as opposed to the one we want. */
  private playingTag: number | null = null;
  private mixerActive = false;
  private commentSeq = 0;
  private mutedDeviceIds: string[] = [];

  subscribe(listener: LiveEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(event: LiveEvent) {
    for (const listener of this.listeners) listener(event);
  }

  private async ensureEngine() {
    if (this.engineReady) return;
    // Two callers can reach here before either finishes creating, so share one in-flight promise.
    if (!this.creating) this.creating = this.createEngine();
    try {
      await this.creating;
    } finally {
      this.creating = null;
    }
  }

  private async createEngine() {
    // The native engine outlives this module: a Fast Refresh (or any re-evaluation) gives us a
    // fresh singleton with engineReady=false while Zego still holds a live instance. Creating a
    // second one is the "multiple instances" failure, so adopt the existing one when present.
    let existing: ZegoExpressEngine | null = null;
    try {
      existing = ZegoExpressEngine.instance();
    } catch {
      existing = null;
    }

    if (!existing) {
      // appSign empty is the documented pairing for token auth; the token rides on the room config.
      await ZegoExpressEngine.createEngineWithProfile({
        appID: ZEGO_APP_ID,
        appSign: '',
        scenario: ZegoScenario.Default,
      });
    }

    this.attachListeners();
    this.engineReady = true;
  }

  private attachListeners() {
    const engine = ZegoExpressEngine.instance();

    // Clear first: attaching twice would deliver every comment and reaction twice over.
    for (const event of [
      'roomStateUpdate',
      'roomStreamUpdate',
      'roomOnlineUserCountUpdate',
      'playerMediaEvent',
      'roomStreamExtraInfoUpdate',
      'IMRecvBarrageMessage',
      'IMRecvCustomCommand',
      'IMRecvBroadcastMessage',
    ]) {
      try {
        engine.off(event as any, undefined as any);
      } catch {
        // Nothing attached yet.
      }
    }

    engine.on('roomStateUpdate', (_roomId: string, state: number) => {
      this.emit({ type: 'roomState', connected: state === 2 });
      if (state === 2) this.announceJoin();
    });

    engine.on('roomStreamUpdate', (_roomId: string, updateType: number, streamList: any[]) => {
      const ids = (streamList ?? []).map((s) => s?.streamID);
      const isHost = ids.some(
        (id) => id === this.joined?.streamingId || id === this.joined?.mixedStreamId
      );
      if (!isHost) return;
      this.emit({ type: 'publisher', publishing: updateType === ZegoUpdateType.Add });
    });

    engine.on('roomOnlineUserCountUpdate', (_roomId: string, count: number) => {
      this.emit({ type: 'viewers', count });
    });

    engine.on('playerMediaEvent', (_streamId: string, event: number) => {
      // 4/6 = video break/resume, 5/7 = audio break/resume.
      if (event === 4) this.emit({ type: 'hostMedia', videoBroken: true, audioBroken: false });
      if (event === 6) this.emit({ type: 'hostMedia', videoBroken: false, audioBroken: false });
      if (event === 5) this.emit({ type: 'hostMedia', videoBroken: false, audioBroken: true });
      if (event === 7) this.emit({ type: 'hostMedia', videoBroken: false, audioBroken: false });
    });

    engine.on('roomStreamExtraInfoUpdate', (_roomId: string, streamList: any[]) => {
      const extra = streamList?.[0]?.extraInfo;
      if (!extra) return;
      this.handleExtraInfo(extra);
    });

    engine.on('IMRecvBarrageMessage', (_roomId: string, messageList: any[]) => {
      this.handleBarrage(messageList?.[0]);
    });

    engine.on('IMRecvCustomCommand', (_roomId: string, _from: unknown, command: string) => {
      this.handleCommand(command);
    });

    engine.on('IMRecvBroadcastMessage', (_roomId: string, messageList: any[]) => {
      this.handleBroadcast(messageList?.[0]?.message);
    });
  }

  private parse(raw: unknown): any | null {
    if (typeof raw !== 'string') return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  private handleExtraInfo(raw: string) {
    const payload = this.parse(raw);
    if (!payload) return;

    switch (payload.event) {
      case 'PRODUCT_CHANGE': {
        const id = payload.data?.store_product_id ?? payload.data?.product_id;
        if (id) this.emit({ type: 'productChange', storeProductId: String(id) });
        return;
      }
      case 'DELETE_PRODUCT': {
        const id = payload.data?.store_product_id ?? payload.data?.product_id;
        if (id) this.emit({ type: 'productRemoved', storeProductId: String(id) });
        return;
      }
      case 'MULTIPLIER_CHANGE': {
        const multiplier = Number(payload.count);
        this.emit({
          type: 'viewerMultiplier',
          multiplier: Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1,
        });
        return;
      }
      default:
        this.emit({ type: 'unknown', channel: 'extraInfo', payload });
    }
  }

  private handleBarrage(message: any) {
    const payload = this.parse(message?.message);
    if (!payload) return;
    // The host mutes a viewer for everyone by flagging their messages, not by dropping them.
    if (payload.muted) return;

    const fromUser: string | undefined = message?.fromUser?.userName;
    const userName =
      !fromUser || fromUser.startsWith('Anonymous') ? (payload.name ?? 'Anonymous') : fromUser;

    this.emit({
      type: 'comment',
      comment: this.makeComment(payload.comment, userName, payload.source, undefined, false),
    });
  }

  private makeComment(
    text: string,
    userName: string,
    source: unknown,
    tipAmount: string | undefined,
    isOwn: boolean
  ): LiveComment {
    const known: CommentSource =
      source === 'HOST' || source === 'MODERATOR' || source === 'TIP' ? source : 'USER';
    this.commentSeq += 1;
    return {
      id: `c${this.commentSeq}`,
      text: text ?? '',
      userName: userName ?? 'Anonymous',
      source: known,
      tipAmount,
      isOwn,
    };
  }

  private handleCommand(raw: string) {
    const payload = this.parse(raw);
    if (!payload) return;

    switch (payload.type) {
      case 'REACTION_ANNOUCEMENT':
        this.emit({
          type: 'reaction',
          reactionUrl: payload.reactionUrl,
          userName: payload.userName,
        });
        return;
      case 'CART_ANNOUCEMENT':
        this.emit({
          type: 'cartAnnouncement',
          productTitle: payload.productTitle,
          userName: payload.userName,
        });
        return;
      case 'DONATION_ANNOUCEMENT':
        this.emit({
          type: 'comment',
          comment: this.makeComment(
            'Sent a tip',
            payload.userName,
            'TIP',
            payload.donationAmount,
            false
          ),
        });
        return;
      case 'PRODUCT_SOLD_ANNOUNCEMENT':
        this.emit({
          type: 'sold',
          announcement: {
            productName: payload.productName ?? '',
            variantLabel: payload.variantLabel ?? null,
            quantity: Number(payload.qty) || 1,
            productImage: payload.productImage ?? null,
          },
        });
        return;
      case 'START_POLL':
        this.emit({ type: 'pollStarted', poll: payload.data?.poll ?? payload.poll });
        return;
      case 'MUTE_USER':
        this.mutedDeviceIds = (payload.mutedUsers ?? []).map((u: any) => u?.deviceId);
        this.emit({ type: 'mutedUsers', deviceIds: this.mutedDeviceIds });
        return;
      case 'giveaway_start':
        this.emit({
          type: 'giveawayStarted',
          productId: String(payload.eventData?.productId ?? ''),
          variantId: payload.eventData?.variantId ?? null,
        });
        return;
      case 'giveaway_end':
        this.emit({
          type: 'giveawayEnded',
          productId: String(payload.eventData?.productId ?? ''),
          winner: payload.eventData?.winner,
        });
        return;
      default:
        this.emit({ type: 'unknown', channel: 'customCommand', payload });
    }
  }

  private handleBroadcast(raw: string) {
    const payload = this.parse(raw);
    if (!payload) return;

    switch (payload.type) {
      case 'START_POLL':
        this.emit({ type: 'pollStarted', poll: payload.data?.poll });
        return;
      case 'BROADCAST_POLL_RESULTS':
        this.emit({ type: 'pollResults', results: payload.data });
        return;
      case 'END_POLL':
        this.emit({ type: 'pollEnded' });
        return;
      case 'MUTE_USER':
        this.mutedDeviceIds = (payload.data?.mutedUsers ?? []).map((u: any) => u?.deviceId);
        this.emit({ type: 'mutedUsers', deviceIds: this.mutedDeviceIds });
        return;
      case 'STREAM_ENDED':
        this.emit({ type: 'streamEnded' });
        return;
      case 'MIXER_STATE':
        this.applyMixerState(!!payload.active);
        return;
      default:
        this.emit({ type: 'unknown', channel: 'broadcast', payload });
    }
  }

  /** Cohost went on or off air: swap which stream feeds the already-bound view. */
  private async applyMixerState(active: boolean) {
    this.mixerActive = active;
    this.emit({ type: 'mixer', active });
    const target = this.targetStreamId();
    if (!target || target === this.playingStreamId) return;
    await this.playStream(target);
  }

  private targetStreamId(): string | null {
    if (!this.joined) return null;
    return this.mixerActive && this.joined.mixedStreamId
      ? this.joined.mixedStreamId
      : this.joined.streamingId;
  }

  private announceJoin() {
    if (!this.joined) return;
    ZegoExpressEngine.instance()
      .sendCustomCommand(
        this.joined.roomId,
        JSON.stringify({ type: 'USER_JOINED', userName: this.joined.viewerName }),
        []
      )
      .catch((error) => captureError(error, { at: 'live.announceJoin' }));
  }

  /** Runs room operations one at a time, in call order. */
  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.queue.then(operation, operation);
    this.queue = result.catch(() => undefined);
    return result;
  }

  join(params: JoinParams) {
    return this.enqueue(() => this.joinNow(params));
  }

  leave() {
    return this.enqueue(() => this.leaveNow());
  }

  private async joinNow(params: JoinParams) {
    await this.ensureEngine();
    if (this.joined?.streamingId === params.streamingId) return;
    if (this.joined) await this.leaveNow();

    this.joined = params;
    this.mixerActive = false;
    const result = await ZegoExpressEngine.instance().loginRoom(
      params.roomId,
      new ZegoUser(params.viewerId, params.viewerName),
      new ZegoRoomConfig(0, true, params.token)
    );
    if (result?.errorCode) {
      throw new Error(`loginRoom failed with ${result.errorCode}`);
    }
  }

  /**
   * Point the video at a native view. Safe to call repeatedly — rebinding to a different view is
   * how a mini-player (and later PIP) takes over without disturbing the room session.
   */
  /**
   * `force` re-issues even when nothing looks changed. A surface that regains focus after another
   * screen sat on top has the same tag and stream as before, so the guard below would skip it and
   * leave a dead view — which is exactly how Home lost its picture after a round trip.
   */
  async bindView(reactTag: number | null, force = false) {
    const target = this.targetStreamId();
    // Idempotent only when the same view already holds the same stream; a different view has to
    // go through playStream so the picture actually moves.
    if (
      !force &&
      reactTag === this.boundTag &&
      reactTag === this.playingTag &&
      target &&
      target === this.playingStreamId
    ) {
      return;
    }
    this.boundTag = reactTag;
    if (!target || reactTag == null) return;
    await this.playStream(target);
  }

  /**
   * Re-issues `startPlayingStream` for the bound view even when nothing changed. Needed after the
   * app returns to the foreground: Zego still believes it is playing, so the idempotence guard in
   * `bindView` would skip the call and leave a dead surface.
   */
  async refreshPlayback() {
    const target = this.targetStreamId();
    if (!target || this.boundTag == null) return;
    this.playingStreamId = target;
    this.playingTag = this.boundTag;
    await ZegoExpressEngine.instance().startPlayingStream(
      target,
      new ZegoView(this.boundTag, 1, 0),
      new ZegoPlayerConfig()
    );
  }

  private async playStream(streamId: string) {
    if (this.boundTag == null) return;
    const previous = this.playingStreamId;

    // Zego ignores a new canvas for a stream it is already playing, so moving the picture to a
    // different view means stopping first. Without this the Home card kept the video and the
    // full-screen player opened black — the same stream id, a new view, and no visible change.
    const movingView = this.playingTag != null && this.playingTag !== this.boundTag;
    if (previous && (previous !== streamId || movingView)) {
      await ZegoExpressEngine.instance().stopPlayingStream(previous);
    }

    this.playingStreamId = streamId;
    this.playingTag = this.boundTag;
    await ZegoExpressEngine.instance().startPlayingStream(
      streamId,
      new ZegoView(this.boundTag, 1, 0),
      new ZegoPlayerConfig()
    );
    this.emit({ type: 'videoBound', tag: this.playingTag });
  }

  setMuted(muted: boolean) {
    if (!this.engineReady) return;
    ZegoExpressEngine.instance().muteSpeaker(muted);
  }

  async sendComment(text: string, deviceId: string): Promise<LiveComment | null> {
    if (!this.joined || !text.trim()) return null;
    const muted = this.mutedDeviceIds.includes(deviceId);
    await ZegoExpressEngine.instance().sendBarrageMessage(
      this.joined.roomId,
      JSON.stringify({
        name: this.joined.viewerName,
        comment: text,
        source: 'USER',
        deviceId,
        muted,
        isBanned: false,
      })
    );
    return this.makeComment(text, this.joined.viewerName, 'USER', undefined, true);
  }

  /**
   * Reactions are viewer-originated, and `sendCustomCommand` does not echo to the sender — so
   * the local event is emitted here or the person reacting sees nothing. Same for the cart
   * announcement below.
   */
  async sendReaction(reactionUrl: string) {
    if (!this.joined) return;
    const userName = this.joined.viewerName;
    await ZegoExpressEngine.instance().sendCustomCommand(
      this.joined.roomId,
      JSON.stringify({
        type: 'REACTION_ANNOUCEMENT',
        reactionUrl,
        userName,
        roomId: this.joined.roomId,
      }),
      []
    );
    this.emit({ type: 'reaction', reactionUrl, userName });
  }

  async sendCartAnnouncement(productTitle: string) {
    if (!this.joined || !productTitle.trim()) return;
    const userName = this.joined.viewerName;
    await ZegoExpressEngine.instance().sendCustomCommand(
      this.joined.roomId,
      JSON.stringify({
        type: 'CART_ANNOUCEMENT',
        productTitle,
        userName,
        roomId: this.joined.roomId,
      }),
      []
    );
    this.emit({ type: 'cartAnnouncement', productTitle, userName });
  }

  private async leaveNow() {
    if (!this.engineReady || !this.joined) return;
    const engine = ZegoExpressEngine.instance();
    if (this.playingStreamId) await engine.stopPlayingStream(this.playingStreamId);
    await engine.logoutRoom(this.joined.roomId);
    this.playingStreamId = null;
    this.playingTag = null;
    this.boundTag = null;
    this.joined = null;
    this.emit({ type: 'videoBound', tag: null });
  }

  /**
   * Only for app teardown. Navigating away must not reach this — leaving the engine alive is
   * what lets playback continue behind other screens.
   */
  async destroy() {
    if (!this.engineReady) return;
    await this.leave();
    this.creating = null;
    ZegoExpressEngine.destroyEngine();
    this.engineReady = false;
  }
}

export const liveStreamService = new LiveStreamService();
