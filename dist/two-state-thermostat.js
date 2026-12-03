const Et = globalThis, qt = Et.ShadowRoot && (Et.ShadyCSS === void 0 || Et.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, Gt = /* @__PURE__ */ Symbol(), le = /* @__PURE__ */ new WeakMap();
let He = class {
  constructor(e, i, n) {
    if (this._$cssResult$ = !0, n !== Gt) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = i;
  }
  get styleSheet() {
    let e = this.o;
    const i = this.t;
    if (qt && e === void 0) {
      const n = i !== void 0 && i.length === 1;
      n && (e = le.get(i)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), n && le.set(i, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const ui = (t) => new He(typeof t == "string" ? t : t + "", void 0, Gt), q = (t, ...e) => {
  const i = t.length === 1 ? t[0] : e.reduce((n, o, r) => n + ((s) => {
    if (s._$cssResult$ === !0) return s.cssText;
    if (typeof s == "number") return s;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + s + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(o) + t[r + 1], t[0]);
  return new He(i, t, Gt);
}, di = (t, e) => {
  if (qt) t.adoptedStyleSheets = e.map((i) => i instanceof CSSStyleSheet ? i : i.styleSheet);
  else for (const i of e) {
    const n = document.createElement("style"), o = Et.litNonce;
    o !== void 0 && n.setAttribute("nonce", o), n.textContent = i.cssText, t.appendChild(n);
  }
}, ce = qt ? (t) => t : (t) => t instanceof CSSStyleSheet ? ((e) => {
  let i = "";
  for (const n of e.cssRules) i += n.cssText;
  return ui(i);
})(t) : t;
const { is: hi, defineProperty: fi, getOwnPropertyDescriptor: pi, getOwnPropertyNames: _i, getOwnPropertySymbols: mi, getPrototypeOf: vi } = Object, Tt = globalThis, ue = Tt.trustedTypes, gi = ue ? ue.emptyScript : "", yi = Tt.reactiveElementPolyfillSupport, ct = (t, e) => t, Ct = { toAttribute(t, e) {
  switch (e) {
    case Boolean:
      t = t ? gi : null;
      break;
    case Object:
    case Array:
      t = t == null ? t : JSON.stringify(t);
  }
  return t;
}, fromAttribute(t, e) {
  let i = t;
  switch (e) {
    case Boolean:
      i = t !== null;
      break;
    case Number:
      i = t === null ? null : Number(t);
      break;
    case Object:
    case Array:
      try {
        i = JSON.parse(t);
      } catch {
        i = null;
      }
  }
  return i;
} }, Xt = (t, e) => !hi(t, e), de = { attribute: !0, type: String, converter: Ct, reflect: !1, useDefault: !1, hasChanged: Xt };
Symbol.metadata ??= /* @__PURE__ */ Symbol("metadata"), Tt.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let Y = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, i = de) {
    if (i.state && (i.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((i = Object.create(i)).wrapped = !0), this.elementProperties.set(e, i), !i.noAccessor) {
      const n = /* @__PURE__ */ Symbol(), o = this.getPropertyDescriptor(e, n, i);
      o !== void 0 && fi(this.prototype, e, o);
    }
  }
  static getPropertyDescriptor(e, i, n) {
    const { get: o, set: r } = pi(this.prototype, e) ?? { get() {
      return this[i];
    }, set(s) {
      this[i] = s;
    } };
    return { get: o, set(s) {
      const a = o?.call(this);
      r?.call(this, s), this.requestUpdate(e, a, n);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? de;
  }
  static _$Ei() {
    if (this.hasOwnProperty(ct("elementProperties"))) return;
    const e = vi(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(ct("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(ct("properties"))) {
      const i = this.properties, n = [..._i(i), ...mi(i)];
      for (const o of n) this.createProperty(o, i[o]);
    }
    const e = this[Symbol.metadata];
    if (e !== null) {
      const i = litPropertyMetadata.get(e);
      if (i !== void 0) for (const [n, o] of i) this.elementProperties.set(n, o);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [i, n] of this.elementProperties) {
      const o = this._$Eu(i, n);
      o !== void 0 && this._$Eh.set(o, i);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    const i = [];
    if (Array.isArray(e)) {
      const n = new Set(e.flat(1 / 0).reverse());
      for (const o of n) i.unshift(ce(o));
    } else e !== void 0 && i.push(ce(e));
    return i;
  }
  static _$Eu(e, i) {
    const n = i.attribute;
    return n === !1 ? void 0 : typeof n == "string" ? n : typeof e == "string" ? e.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
  }
  addController(e) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
  }
  removeController(e) {
    this._$EO?.delete(e);
  }
  _$E_() {
    const e = /* @__PURE__ */ new Map(), i = this.constructor.elementProperties;
    for (const n of i.keys()) this.hasOwnProperty(n) && (e.set(n, this[n]), delete this[n]);
    e.size > 0 && (this._$Ep = e);
  }
  createRenderRoot() {
    const e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return di(e, this.constructor.elementStyles), e;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
  }
  enableUpdating(e) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((e) => e.hostDisconnected?.());
  }
  attributeChangedCallback(e, i, n) {
    this._$AK(e, n);
  }
  _$ET(e, i) {
    const n = this.constructor.elementProperties.get(e), o = this.constructor._$Eu(e, n);
    if (o !== void 0 && n.reflect === !0) {
      const r = (n.converter?.toAttribute !== void 0 ? n.converter : Ct).toAttribute(i, n.type);
      this._$Em = e, r == null ? this.removeAttribute(o) : this.setAttribute(o, r), this._$Em = null;
    }
  }
  _$AK(e, i) {
    const n = this.constructor, o = n._$Eh.get(e);
    if (o !== void 0 && this._$Em !== o) {
      const r = n.getPropertyOptions(o), s = typeof r.converter == "function" ? { fromAttribute: r.converter } : r.converter?.fromAttribute !== void 0 ? r.converter : Ct;
      this._$Em = o;
      const a = s.fromAttribute(i, r.type);
      this[o] = a ?? this._$Ej?.get(o) ?? a, this._$Em = null;
    }
  }
  requestUpdate(e, i, n, o = !1, r) {
    if (e !== void 0) {
      const s = this.constructor;
      if (o === !1 && (r = this[e]), n ??= s.getPropertyOptions(e), !((n.hasChanged ?? Xt)(r, i) || n.useDefault && n.reflect && r === this._$Ej?.get(e) && !this.hasAttribute(s._$Eu(e, n)))) return;
      this.C(e, i, n);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, i, { useDefault: n, reflect: o, wrapped: r }, s) {
    n && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, s ?? i ?? this[e]), r !== !0 || s !== void 0) || (this._$AL.has(e) || (this.hasUpdated || n || (i = void 0), this._$AL.set(e, i)), o === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (i) {
      Promise.reject(i);
    }
    const e = this.scheduleUpdate();
    return e != null && await e, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [o, r] of this._$Ep) this[o] = r;
        this._$Ep = void 0;
      }
      const n = this.constructor.elementProperties;
      if (n.size > 0) for (const [o, r] of n) {
        const { wrapped: s } = r, a = this[o];
        s !== !0 || this._$AL.has(o) || a === void 0 || this.C(o, void 0, r, a);
      }
    }
    let e = !1;
    const i = this._$AL;
    try {
      e = this.shouldUpdate(i), e ? (this.willUpdate(i), this._$EO?.forEach((n) => n.hostUpdate?.()), this.update(i)) : this._$EM();
    } catch (n) {
      throw e = !1, this._$EM(), n;
    }
    e && this._$AE(i);
  }
  willUpdate(e) {
  }
  _$AE(e) {
    this._$EO?.forEach((i) => i.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(e) {
    return !0;
  }
  update(e) {
    this._$Eq &&= this._$Eq.forEach((i) => this._$ET(i, this[i])), this._$EM();
  }
  updated(e) {
  }
  firstUpdated(e) {
  }
};
Y.elementStyles = [], Y.shadowRootOptions = { mode: "open" }, Y[ct("elementProperties")] = /* @__PURE__ */ new Map(), Y[ct("finalized")] = /* @__PURE__ */ new Map(), yi?.({ ReactiveElement: Y }), (Tt.reactiveElementVersions ??= []).push("2.1.2");
const Yt = globalThis, he = (t) => t, kt = Yt.trustedTypes, fe = kt ? kt.createPolicy("lit-html", { createHTML: (t) => t }) : void 0, Ue = "$lit$", U = `lit$${Math.random().toFixed(9).slice(2)}$`, Be = "?" + U, bi = `<${Be}>`, j = document, dt = () => j.createComment(""), ht = (t) => t === null || typeof t != "object" && typeof t != "function", Zt = Array.isArray, $i = (t) => Zt(t) || typeof t?.[Symbol.iterator] == "function", Nt = `[ 	
\f\r]`, st = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, pe = /-->/g, _e = />/g, I = RegExp(`>|${Nt}(?:([^\\s"'>=/]+)(${Nt}*=${Nt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), me = /'/g, ve = /"/g, Fe = /^(?:script|style|textarea|title)$/i, Ne = (t) => (e, ...i) => ({ _$litType$: t, strings: e, values: i }), f = Ne(1), H = Ne(2), Q = /* @__PURE__ */ Symbol.for("lit-noChange"), h = /* @__PURE__ */ Symbol.for("lit-nothing"), ge = /* @__PURE__ */ new WeakMap(), z = j.createTreeWalker(j, 129);
function Re(t, e) {
  if (!Zt(t) || !t.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return fe !== void 0 ? fe.createHTML(e) : e;
}
const wi = (t, e) => {
  const i = t.length - 1, n = [];
  let o, r = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", s = st;
  for (let a = 0; a < i; a++) {
    const l = t[a];
    let c, d, u = -1, p = 0;
    for (; p < l.length && (s.lastIndex = p, d = s.exec(l), d !== null); ) p = s.lastIndex, s === st ? d[1] === "!--" ? s = pe : d[1] !== void 0 ? s = _e : d[2] !== void 0 ? (Fe.test(d[2]) && (o = RegExp("</" + d[2], "g")), s = I) : d[3] !== void 0 && (s = I) : s === I ? d[0] === ">" ? (s = o ?? st, u = -1) : d[1] === void 0 ? u = -2 : (u = s.lastIndex - d[2].length, c = d[1], s = d[3] === void 0 ? I : d[3] === '"' ? ve : me) : s === ve || s === me ? s = I : s === pe || s === _e ? s = st : (s = I, o = void 0);
    const m = s === I && t[a + 1].startsWith("/>") ? " " : "";
    r += s === st ? l + bi : u >= 0 ? (n.push(c), l.slice(0, u) + Ue + l.slice(u) + U + m) : l + U + (u === -2 ? a : m);
  }
  return [Re(t, r + (t[i] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), n];
};
class ft {
  constructor({ strings: e, _$litType$: i }, n) {
    let o;
    this.parts = [];
    let r = 0, s = 0;
    const a = e.length - 1, l = this.parts, [c, d] = wi(e, i);
    if (this.el = ft.createElement(c, n), z.currentNode = this.el.content, i === 2 || i === 3) {
      const u = this.el.content.firstChild;
      u.replaceWith(...u.childNodes);
    }
    for (; (o = z.nextNode()) !== null && l.length < a; ) {
      if (o.nodeType === 1) {
        if (o.hasAttributes()) for (const u of o.getAttributeNames()) if (u.endsWith(Ue)) {
          const p = d[s++], m = o.getAttribute(u).split(U), x = /([.?@])?(.*)/.exec(p);
          l.push({ type: 1, index: r, name: x[2], strings: m, ctor: x[1] === "." ? Ai : x[1] === "?" ? Si : x[1] === "@" ? Ei : Ot }), o.removeAttribute(u);
        } else u.startsWith(U) && (l.push({ type: 6, index: r }), o.removeAttribute(u));
        if (Fe.test(o.tagName)) {
          const u = o.textContent.split(U), p = u.length - 1;
          if (p > 0) {
            o.textContent = kt ? kt.emptyScript : "";
            for (let m = 0; m < p; m++) o.append(u[m], dt()), z.nextNode(), l.push({ type: 2, index: ++r });
            o.append(u[p], dt());
          }
        }
      } else if (o.nodeType === 8) if (o.data === Be) l.push({ type: 2, index: r });
      else {
        let u = -1;
        for (; (u = o.data.indexOf(U, u + 1)) !== -1; ) l.push({ type: 7, index: r }), u += U.length - 1;
      }
      r++;
    }
  }
  static createElement(e, i) {
    const n = j.createElement("template");
    return n.innerHTML = e, n;
  }
}
function tt(t, e, i = t, n) {
  if (e === Q) return e;
  let o = n !== void 0 ? i._$Co?.[n] : i._$Cl;
  const r = ht(e) ? void 0 : e._$litDirective$;
  return o?.constructor !== r && (o?._$AO?.(!1), r === void 0 ? o = void 0 : (o = new r(t), o._$AT(t, i, n)), n !== void 0 ? (i._$Co ??= [])[n] = o : i._$Cl = o), o !== void 0 && (e = tt(t, o._$AS(t, e.values), o, n)), e;
}
class xi {
  constructor(e, i) {
    this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = i;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(e) {
    const { el: { content: i }, parts: n } = this._$AD, o = (e?.creationScope ?? j).importNode(i, !0);
    z.currentNode = o;
    let r = z.nextNode(), s = 0, a = 0, l = n[0];
    for (; l !== void 0; ) {
      if (s === l.index) {
        let c;
        l.type === 2 ? c = new mt(r, r.nextSibling, this, e) : l.type === 1 ? c = new l.ctor(r, l.name, l.strings, this, e) : l.type === 6 && (c = new Ci(r, this, e)), this._$AV.push(c), l = n[++a];
      }
      s !== l?.index && (r = z.nextNode(), s++);
    }
    return z.currentNode = j, o;
  }
  p(e) {
    let i = 0;
    for (const n of this._$AV) n !== void 0 && (n.strings !== void 0 ? (n._$AI(e, n, i), i += n.strings.length - 2) : n._$AI(e[i])), i++;
  }
}
class mt {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, i, n, o) {
    this.type = 2, this._$AH = h, this._$AN = void 0, this._$AA = e, this._$AB = i, this._$AM = n, this.options = o, this._$Cv = o?.isConnected ?? !0;
  }
  get parentNode() {
    let e = this._$AA.parentNode;
    const i = this._$AM;
    return i !== void 0 && e?.nodeType === 11 && (e = i.parentNode), e;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(e, i = this) {
    e = tt(this, e, i), ht(e) ? e === h || e == null || e === "" ? (this._$AH !== h && this._$AR(), this._$AH = h) : e !== this._$AH && e !== Q && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : $i(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== h && ht(this._$AH) ? this._$AA.nextSibling.data = e : this.T(j.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: i, _$litType$: n } = e, o = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = ft.createElement(Re(n.h, n.h[0]), this.options)), n);
    if (this._$AH?._$AD === o) this._$AH.p(i);
    else {
      const r = new xi(o, this), s = r.u(this.options);
      r.p(i), this.T(s), this._$AH = r;
    }
  }
  _$AC(e) {
    let i = ge.get(e.strings);
    return i === void 0 && ge.set(e.strings, i = new ft(e)), i;
  }
  k(e) {
    Zt(this._$AH) || (this._$AH = [], this._$AR());
    const i = this._$AH;
    let n, o = 0;
    for (const r of e) o === i.length ? i.push(n = new mt(this.O(dt()), this.O(dt()), this, this.options)) : n = i[o], n._$AI(r), o++;
    o < i.length && (this._$AR(n && n._$AB.nextSibling, o), i.length = o);
  }
  _$AR(e = this._$AA.nextSibling, i) {
    for (this._$AP?.(!1, !0, i); e !== this._$AB; ) {
      const n = he(e).nextSibling;
      he(e).remove(), e = n;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class Ot {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, i, n, o, r) {
    this.type = 1, this._$AH = h, this._$AN = void 0, this.element = e, this.name = i, this._$AM = o, this.options = r, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(new String()), this.strings = n) : this._$AH = h;
  }
  _$AI(e, i = this, n, o) {
    const r = this.strings;
    let s = !1;
    if (r === void 0) e = tt(this, e, i, 0), s = !ht(e) || e !== this._$AH && e !== Q, s && (this._$AH = e);
    else {
      const a = e;
      let l, c;
      for (e = r[0], l = 0; l < r.length - 1; l++) c = tt(this, a[n + l], i, l), c === Q && (c = this._$AH[l]), s ||= !ht(c) || c !== this._$AH[l], c === h ? e = h : e !== h && (e += (c ?? "") + r[l + 1]), this._$AH[l] = c;
    }
    s && !o && this.j(e);
  }
  j(e) {
    e === h ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
class Ai extends Ot {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === h ? void 0 : e;
  }
}
class Si extends Ot {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== h);
  }
}
class Ei extends Ot {
  constructor(e, i, n, o, r) {
    super(e, i, n, o, r), this.type = 5;
  }
  _$AI(e, i = this) {
    if ((e = tt(this, e, i, 0) ?? h) === Q) return;
    const n = this._$AH, o = e === h && n !== h || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, r = e !== h && (n === h || o);
    o && this.element.removeEventListener(this.name, this, n), r && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class Ci {
  constructor(e, i, n) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = i, this.options = n;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    tt(this, e);
  }
}
const ki = Yt.litHtmlPolyfillSupport;
ki?.(ft, mt), (Yt.litHtmlVersions ??= []).push("3.3.3");
const Mi = (t, e, i) => {
  const n = i?.renderBefore ?? e;
  let o = n._$litPart$;
  if (o === void 0) {
    const r = i?.renderBefore ?? null;
    n._$litPart$ = o = new mt(e.insertBefore(dt(), r), r, void 0, i ?? {});
  }
  return o._$AI(t), o;
};
const Jt = globalThis;
class A extends Y {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const i = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Mi(i, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return Q;
  }
}
A._$litElement$ = !0, A.finalized = !0, Jt.litElementHydrateSupport?.({ LitElement: A });
const Ti = Jt.litElementPolyfillSupport;
Ti?.({ LitElement: A });
(Jt.litElementVersions ??= []).push("4.2.2");
const L = (t) => (e, i) => {
  i !== void 0 ? i.addInitializer(() => {
    customElements.define(t, e);
  }) : customElements.define(t, e);
};
const Oi = { attribute: !0, type: String, converter: Ct, reflect: !1, hasChanged: Xt }, Pi = (t = Oi, e, i) => {
  const { kind: n, metadata: o } = i;
  let r = globalThis.litPropertyMetadata.get(o);
  if (r === void 0 && globalThis.litPropertyMetadata.set(o, r = /* @__PURE__ */ new Map()), n === "setter" && ((t = Object.create(t)).wrapped = !0), r.set(i.name, t), n === "accessor") {
    const { name: s } = i;
    return { set(a) {
      const l = e.get.call(this);
      e.set.call(this, a), this.requestUpdate(s, l, t, !0, a);
    }, init(a) {
      return a !== void 0 && this.C(s, void 0, t, a), a;
    } };
  }
  if (n === "setter") {
    const { name: s } = i;
    return function(a) {
      const l = this[s];
      e.call(this, a), this.requestUpdate(s, l, t, !0, a);
    };
  }
  throw Error("Unsupported decorator location: " + n);
};
function _(t) {
  return (e, i) => typeof i == "object" ? Pi(t, e, i) : ((n, o, r) => {
    const s = o.hasOwnProperty(r);
    return o.constructor.createProperty(r, n), s ? Object.getOwnPropertyDescriptor(o, r) : void 0;
  })(t, e, i);
}
function S(t) {
  return _({ ...t, state: !0, attribute: !1 });
}
const Vt = "two-state-thermostat", Qt = "two-state-thermostat", Ie = "Two State Thermostat", ze = "0.7.5", Di = "https://github.com/ryanandrewbaker/two-state-thermostat", te = "heat_cool", ee = "fan_only", ie = 0.5, ne = 2, ye = 2, Li = 5, Hi = 35, je = [
  { value: "quiet", label: "Quiet" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" }
], Ui = {
  off: "Off",
  idle: "Idle",
  boost_heating: "Boost Heating",
  maintain_heating: "Maintain Heating",
  boost_cooling: "Boost Cooling",
  maintain_cooling: "Maintain Cooling",
  dry: "Dry Mode",
  fan: "Fan",
  unknown: "Unknown"
}, Ve = "auto", Bi = [
  "climate",
  "input_boolean",
  "input_select",
  "script",
  "switch"
], Fi = ["climate.set_fan_mode"], w = 135, B = 405, vt = B - w;
function gt(t, e) {
  if (!(!t || !e))
    return t.states[e];
}
function Ni(t) {
  return t ? t.state !== "unavailable" && t.state !== "unknown" : !1;
}
const Ri = ["_auto_climate", "_climate"], Ke = {
  temperature_entity: (t) => `sensor.${t}_control_temperature`,
  operating_state_entity: (t) => `sensor.${t}_auto_operating_state`,
  fan_auto_entity: (t) => `input_boolean.${t}_fan_automatic`,
  fan_override_entity: (t) => `input_select.${t}_fan_override`,
  effective_fan_entity: (t) => `sensor.${t}_effective_fan_mode`,
  recommended_fan_entity: (t) => `sensor.${t}_automatic_fan_recommendation`,
  boost_script_entity: (t) => `script.${t}_climate_boost`,
  boost_cancel_script_entity: (t) => `script.${t}_climate_cancel_boost`,
  boost_active_entity: (t) => `input_boolean.${t}_climate_boost`,
  boost_timer_entity: (t) => `timer.${t}_climate_boost`,
  shutoff_confirm_script_entity: (t) => `script.${t}_climate_shutoff_confirm`,
  shutoff_cancel_script_entity: (t) => `script.${t}_climate_shutoff_cancel`,
  shutoff_expires_entity: (t) => `input_datetime.${t}_climate_shutoff_expires`,
  shutoff_expires_epoch_entity: (t) => `input_number.${t}_climate_shutoff_expires_epoch`,
  shutoff_timer_entity: (t) => `timer.${t}_climate_shutoff`,
  dry_entity: (t) => `switch.${t}_dry_mode`,
  humidity_entity: (t) => `sensor.${t}_humidity`
}, Ii = {
  temperature_entity: "temperature_entity",
  operating_state_entity: "operating_state_entity",
  fan_auto_entity: "fan_auto_entity",
  fan_override_entity: "fan_override_entity",
  effective_fan_entity: "effective_fan_entity",
  recommended_fan_entity: "recommended_fan_entity",
  boost_script_entity: "boost_script_entity",
  boost_cancel_script_entity: "boost_cancel_script_entity",
  boost_active_entity: "boost_active_entity",
  boost_timer_entity: "boost_timer_entity",
  shutoff_confirm_script_entity: "shutoff_confirm_script_entity",
  shutoff_cancel_script_entity: "shutoff_cancel_script_entity",
  shutoff_expires_entity: "shutoff_expires_entity",
  shutoff_expires_epoch_entity: "shutoff_expires_epoch_entity",
  shutoff_timer_entity: "shutoff_timer_entity",
  dry_entity: "dry_entity",
  humidity_entity: "humidity_entity"
}, At = {
  power_on_mode: "power_on_mode",
  fan_options: "fan_options",
  target_step: "target_step",
  minimum_target_separation: "minimum_target_separation"
};
function be(t, e) {
  const i = t[e];
  return typeof i == "string" && i.trim() !== "" ? i : void 0;
}
function $e(t, e) {
  const i = t[e];
  if (typeof i == "number" && Number.isFinite(i)) return i;
  if (typeof i == "string" && i.trim() !== "") {
    const n = Number(i);
    return Number.isFinite(n) ? n : void 0;
  }
}
function zi(t, e) {
  const i = t[e];
  if (!Array.isArray(i) || i.length === 0) return;
  if (typeof i[0] == "string")
    return i.map((o) => {
      const r = String(o);
      return { value: r, label: r };
    });
  const n = [];
  for (const o of i) {
    if (typeof o != "object" || o === null) continue;
    const r = o;
    typeof r.value == "string" && n.push({
      value: r.value,
      label: typeof r.label == "string" ? r.label : r.value
    });
  }
  return n.length ? n : void 0;
}
function Pt(t) {
  return t.entity?.trim() || t.climate_entity?.trim() || void 0;
}
function We(t) {
  const e = t.split(".");
  if (e.length !== 2 || e[0] !== "climate") return null;
  const i = e[1];
  for (const n of Ri)
    if (i.endsWith(n))
      return i.slice(0, -n.length);
  return i;
}
function qe(t, e) {
  if (!t) return {};
  const i = We(e);
  if (!i) return {};
  const n = {};
  for (const [o, r] of Object.entries(Ke)) {
    const s = r(i);
    t.states[s] && (n[o] = s);
  }
  return n;
}
function Ge(t, e) {
  const i = gt(t, e);
  if (!i) return {};
  const n = i.attributes, o = {};
  for (const [r, s] of Object.entries(
    Ii
  )) {
    const a = be(n, s);
    a && (o[r] = a);
  }
  return {
    ...o,
    power_on_mode: be(
      n,
      At.power_on_mode
    ),
    fan_options: zi(
      n,
      At.fan_options
    ),
    target_step: $e(
      n,
      At.target_step
    ),
    minimum_target_separation: $e(
      n,
      At.minimum_target_separation
    )
  };
}
function y(t, e, i, n) {
  if (t?.trim()) return t.trim();
  if (e) return e;
  if (i) return i;
  if (n) return n;
}
function at(t, e) {
  const i = We(t);
  if (i)
    return Ke[e](i);
}
function Rt(t, e, i) {
  return t !== void 0 ? t : e !== void 0 ? e : i;
}
function ji(t, e) {
  if (t !== void 0) return t;
  if (e !== void 0) return e;
}
function Dt(t, e) {
  const i = Pt(e) ?? "", n = i ? Ge(t, i) : {}, o = i ? qe(t, i) : {}, r = {
    type: e.type,
    entity: i,
    climate_entity: i,
    name: e.name,
    temperature_entity: y(
      e.temperature_entity,
      n.temperature_entity,
      o.temperature_entity
    ),
    operating_state_entity: y(
      e.operating_state_entity,
      n.operating_state_entity,
      o.operating_state_entity
    ),
    fan_auto_entity: y(
      e.fan_auto_entity,
      n.fan_auto_entity,
      o.fan_auto_entity
    ),
    fan_override_entity: y(
      e.fan_override_entity,
      n.fan_override_entity,
      o.fan_override_entity
    ),
    effective_fan_entity: y(
      e.effective_fan_entity,
      n.effective_fan_entity,
      o.effective_fan_entity
    ),
    recommended_fan_entity: y(
      e.recommended_fan_entity,
      n.recommended_fan_entity,
      o.recommended_fan_entity
    ),
    boost_script_entity: y(
      e.boost_script_entity,
      n.boost_script_entity,
      o.boost_script_entity
    ),
    boost_cancel_script_entity: y(
      e.boost_cancel_script_entity,
      n.boost_cancel_script_entity,
      o.boost_cancel_script_entity
    ),
    boost_active_entity: y(
      e.boost_active_entity,
      n.boost_active_entity,
      o.boost_active_entity
    ),
    boost_timer_entity: y(
      e.boost_timer_entity,
      n.boost_timer_entity,
      o.boost_timer_entity
    ),
    shutoff_confirm_script_entity: y(
      e.shutoff_confirm_script_entity,
      n.shutoff_confirm_script_entity,
      o.shutoff_confirm_script_entity,
      at(i, "shutoff_confirm_script_entity")
    ),
    shutoff_cancel_script_entity: y(
      e.shutoff_cancel_script_entity,
      n.shutoff_cancel_script_entity,
      o.shutoff_cancel_script_entity,
      at(i, "shutoff_cancel_script_entity")
    ),
    shutoff_expires_entity: y(
      e.shutoff_expires_entity,
      n.shutoff_expires_entity,
      o.shutoff_expires_entity,
      at(i, "shutoff_expires_entity")
    ),
    shutoff_expires_epoch_entity: y(
      e.shutoff_expires_epoch_entity,
      n.shutoff_expires_epoch_entity,
      o.shutoff_expires_epoch_entity,
      at(i, "shutoff_expires_epoch_entity")
    ),
    shutoff_timer_entity: y(
      e.shutoff_timer_entity,
      n.shutoff_timer_entity,
      o.shutoff_timer_entity,
      at(i, "shutoff_timer_entity")
    ),
    dry_entity: y(
      e.dry_entity,
      n.dry_entity,
      o.dry_entity
    ),
    humidity_entity: y(
      e.humidity_entity,
      n.humidity_entity,
      o.humidity_entity
    ),
    power_on_mode: Rt(
      e.power_on_mode,
      n.power_on_mode,
      te
    ),
    fan_options: ji(e.fan_options, n.fan_options),
    target_step: Rt(
      e.target_step,
      n.target_step,
      ie
    ),
    minimum_target_separation: Rt(
      e.minimum_target_separation,
      n.minimum_target_separation,
      ne
    ),
    show_countdown: e.show_countdown ?? !0,
    show_recommended_fan: e.show_recommended_fan ?? !0,
    show_effective_targets: e.show_effective_targets ?? !1,
    state_map: e.state_map,
    usesHvacActionFallback: !1
  };
  return r.usesHvacActionFallback = !r.operating_state_entity, r;
}
function Vi(t, e, i) {
  if (e.name?.trim()) return e.name.trim();
  const n = i ? gt(t, i) : void 0;
  return n && t?.formatEntityName ? t.formatEntityName(n) : n && typeof n.attributes.friendly_name == "string" ? n.attributes.friendly_name : i ?? "Two State Thermostat";
}
function Ki(t, e) {
  const i = gt(t, e);
  return i ? i.attributes.target_temp_low !== void 0 && i.attributes.target_temp_high !== void 0 : !1;
}
function Wi(t, e) {
  const i = Ge(t, e);
  if (i.operating_state_entity && t?.states[i.operating_state_entity])
    return !0;
  const n = qe(t, e);
  return !!(n.operating_state_entity && t?.states[n.operating_state_entity]);
}
function qi(t, e) {
  if (!e.startsWith("climate.")) return !1;
  const i = gt(t, e);
  return i ? i.attributes.two_state_thermostat === !0 ? !0 : Ki(t, e) && Wi(t, e) : !1;
}
function Gi(t, e) {
  const i = t[e];
  return typeof i == "string" && i.trim() !== "";
}
function Xi(t, e) {
  if (!e) return "missing";
  const i = gt(t, e);
  return i ? Ni(i) ? "found" : "unavailable" : "missing";
}
function Yi(t, e) {
  const i = Dt(t, e);
  return Pt(e) ? [
    { key: "temperature_entity", label: "Temperature sensor", optional: !0 },
    { key: "operating_state_entity", label: "Operating-state sensor" },
    { key: "fan_auto_entity", label: "Automatic fan control", optional: !0 },
    { key: "fan_override_entity", label: "Manual fan control", optional: !0 },
    { key: "effective_fan_entity", label: "Effective fan mode", optional: !0 },
    { key: "recommended_fan_entity", label: "Recommended fan mode", optional: !0 },
    { key: "boost_script_entity", label: "Boost", optional: !0 },
    { key: "boost_cancel_script_entity", label: "Boost cancel", optional: !0 },
    { key: "boost_active_entity", label: "Boost active", optional: !0 },
    { key: "boost_timer_entity", label: "Boost timer", optional: !0 },
    {
      key: "shutoff_confirm_script_entity",
      label: "Shutoff timer confirm",
      optional: !0
    },
    {
      key: "shutoff_cancel_script_entity",
      label: "Shutoff timer cancel",
      optional: !0
    },
    {
      key: "shutoff_expires_entity",
      label: "Shutoff expiry",
      optional: !0
    },
    {
      key: "shutoff_expires_epoch_entity",
      label: "Shutoff expiry (unix)",
      optional: !0
    },
    { key: "dry_entity", label: "Dry mode", optional: !0 },
    { key: "humidity_entity", label: "Humidity sensor", optional: !0 }
  ].map(({ key: r, label: s, optional: a }) => {
    const l = i[r], c = Xi(t, l), d = Gi(e, r);
    if (r === "operating_state_entity" && !l && i.usesHvacActionFallback)
      return {
        key: r,
        label: s,
        status: "fallback",
        entityId: void 0,
        message: "Using climate hvac_action (Boost/Maintain feedback unavailable)"
      };
    if (a && c === "missing")
      return {
        key: r,
        label: s,
        status: "missing",
        entityId: void 0,
        optional: !0
      };
    let u;
    return c === "unavailable" && l ? u = `${s} references an unavailable entity` : c === "missing" && !a && (u = `${s} not discovered`), {
      key: r,
      label: s,
      status: d ? "override" : c,
      entityId: l,
      optional: a,
      message: u
    };
  }) : [];
}
function we(t) {
  return t.fan_options?.length ? t.fan_options : je;
}
var Zi = Object.defineProperty, Ji = Object.getOwnPropertyDescriptor, Lt = (t, e, i, n) => {
  for (var o = n > 1 ? void 0 : n ? Ji(e, i) : e, r = t.length - 1, s; r >= 0; r--)
    (s = t[r]) && (o = (n ? s(e, i, o) : s(o)) || o);
  return n && o && Zi(e, i, o), o;
};
let et = class extends A {
  constructor() {
    super(...arguments), this._advancedOpen = !1;
  }
  setConfig(t) {
    this._config = { ...t };
  }
  render() {
    if (!this._config) return f``;
    const t = Pt(this._config), e = t ? Yi(this.hass, this._config) : [];
    return f`
      <div class="editor">
        ${t ? h : f`
                <div class="empty-state">
                  Select a Two State Thermostat controller to begin.
                </div>
              `}

        <div class="row">
          <label>Controller entity</label>
          <ha-entity-picker
            .hass=${this.hass}
            .value=${t ?? ""}
            .includeDomains=${["climate"]}
            allow-custom-entity
            @value-changed=${this._onControllerChanged}
          ></ha-entity-picker>
          <p class="hint">
            Select the virtual climate controller. Companion entities are discovered
            automatically from its attributes.
          </p>
        </div>

        <div class="row">
          <label for="name">Display name (optional)</label>
          <input
            id="name"
            type="text"
            .value=${this._config.name ?? ""}
            placeholder="Leave blank to use entity name"
            @change=${(i) => this._update({ name: i.target.value || void 0 })}
          />
        </div>

        ${t && e.length ? f`
                <div class="discovery">
                  <p class="discovery-title">Controller configuration detected</p>
                  ${e.map((i) => this._renderDiscoveryItem(i))}
                </div>
              ` : h}

        <details
          class="advanced"
          ?open=${this._advancedOpen}
          @toggle=${this._onAdvancedToggle}
        >
          <summary>Advanced configuration</summary>
          <div class="advanced-content">
            <p class="hint">
              Explicit values here override auto-discovery from the controller entity.
            </p>

            ${this._entityPicker("temperature_entity", "Temperature entity", ["sensor"])}
            ${this._entityPicker("operating_state_entity", "Operating-state entity", [
      "sensor"
    ])}
            ${this._entityPicker("fan_auto_entity", "Fan auto entity", ["input_boolean"])}
            ${this._entityPicker("fan_override_entity", "Fan override entity", [
      "input_select"
    ])}
            ${this._entityPicker("effective_fan_entity", "Effective fan entity", ["sensor"])}
            ${this._entityPicker("recommended_fan_entity", "Recommended fan entity", [
      "sensor"
    ])}
            ${this._entityPicker("boost_script_entity", "Boost script", ["script"])}
            ${this._entityPicker("boost_cancel_script_entity", "Boost cancel script", [
      "script"
    ])}
            ${this._entityPicker("boost_active_entity", "Boost active entity", [
      "input_boolean"
    ])}
            ${this._entityPicker("boost_timer_entity", "Boost timer", ["timer"])}
            ${this._entityPicker("dry_entity", "Dry mode entity", ["switch"])}
            ${this._entityPicker("humidity_entity", "Humidity entity", ["sensor"])}

            <div class="row">
              <label for="power_on_mode">Power on mode</label>
              <input
                id="power_on_mode"
                type="text"
                .value=${this._config.power_on_mode ?? te}
                @change=${(i) => this._update({
      power_on_mode: i.target.value || void 0
    })}
              />
            </div>

            <div class="row">
              <label for="target_step">Target step</label>
              <input
                id="target_step"
                type="number"
                step="0.1"
                .value=${String(this._config.target_step ?? ie)}
                @change=${(i) => this._update({
      target_step: Number(i.target.value)
    })}
              />
            </div>

            <div class="row">
              <label for="minimum_target_separation">Minimum heat/cool gap</label>
              <input
                id="minimum_target_separation"
                type="number"
                step="0.1"
                .value=${String(
      this._config.minimum_target_separation ?? ne
    )}
                @change=${(i) => this._update({
      minimum_target_separation: Number(
        i.target.value
      )
    })}
              />
              <p class="hint">
                Minimum allowed difference between heating and cooling targets. Default:
                2°C.
              </p>
            </div>

            ${this._checkbox("show_countdown", "Show boost countdown", !0)}
            ${this._checkbox("show_recommended_fan", "Show recommended fan", !0)}
            ${this._checkbox("show_effective_targets", "Show effective targets", !1)}

            <div class="row">
              <label>Fan options (value:label per line)</label>
              <textarea
                rows="4"
                .value=${this._fanOptionsText()}
                @change=${this._updateFanOptions}
              ></textarea>
            </div>
          </div>
        </details>
      </div>
    `;
  }
  _renderDiscoveryItem(t) {
    return t.status === "fallback" ? f`
        <div class="discovery-item">
          <span class="discovery-icon warning">⚠</span>
          <div>
            <div>${t.label}</div>
            <div class="discovery-detail">${t.message}</div>
          </div>
        </div>
      ` : t.status === "unavailable" ? f`
        <div class="discovery-item">
          <span class="discovery-icon warning">⚠</span>
          <div>
            <div>${t.label}</div>
            <div class="discovery-detail">${t.message ?? t.entityId}</div>
          </div>
        </div>
      ` : t.status === "found" || t.status === "override" ? f`
        <div class="discovery-item">
          <span class="discovery-icon found">✓</span>
          <div>
            <div>${t.label}</div>
            ${t.status === "override" ? f`<div class="discovery-detail">Manual override</div>` : h}
          </div>
        </div>
      ` : t.optional ? h : f`
      <div class="discovery-item">
        <span class="discovery-icon warning">⚠</span>
        <div>
          <div>${t.label}</div>
          <div class="discovery-detail">${t.message ?? "Not discovered"}</div>
        </div>
      </div>
    `;
  }
  _entityPicker(t, e, i) {
    const n = this._config[t] ?? "";
    return f`
      <div class="row">
        <label>${e}</label>
        <ha-entity-picker
          .hass=${this.hass}
          .value=${n}
          .includeDomains=${i}
          allow-custom-entity
          @value-changed=${(o) => this._update({
      [t]: o.detail.value || void 0
    })}
        ></ha-entity-picker>
      </div>
    `;
  }
  _onControllerChanged(t) {
    const i = {
      entity: t.detail.value || void 0,
      climate_entity: void 0
    };
    this._update(i);
  }
  _onAdvancedToggle(t) {
    this._advancedOpen = t.target.open;
  }
  _checkbox(t, e, i) {
    const n = this._config[t] ?? i;
    return f`
      <div class="checkbox-row">
        <input
          id=${t}
          type="checkbox"
          .checked=${n}
          @change=${(o) => this._update({
      [t]: o.target.checked
    })}
        />
        <label for=${t}>${e}</label>
      </div>
    `;
  }
  _fanOptionsText() {
    return (this._config.fan_options ?? je).map((e) => `${e.value}:${e.label}`).join(`
`);
  }
  _updateFanOptions(t) {
    const i = t.target.value.split(`
`).map((n) => n.trim()).filter(Boolean).map((n) => {
      const [o, r] = n.split(":");
      return { value: o.trim(), label: (r ?? o).trim() };
    });
    this._update({
      fan_options: i.length ? i : void 0
    });
  }
  _update(t) {
    this._config = { ...this._config, ...t }, this.dispatchEvent(
      new CustomEvent("config-changed", {
        bubbles: !0,
        composed: !0,
        detail: { config: this._config }
      })
    );
  }
};
et.styles = q`
    .editor {
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 8px 0;
    }

    .row {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    label,
    .section-label {
      font-size: 0.8125rem;
      color: var(--secondary-text-color);
    }

    .hint {
      font-size: 0.75rem;
      color: var(--secondary-text-color);
      margin: 0;
    }

    .empty-state {
      padding: 12px;
      border-radius: 8px;
      background: var(--secondary-background-color);
      color: var(--secondary-text-color);
      font-size: 0.875rem;
    }

    .discovery {
      padding: 12px;
      border-radius: 8px;
      border: 1px solid var(--divider-color);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .discovery-title {
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--primary-text-color);
      margin: 0;
    }

    .discovery-item {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      font-size: 0.8125rem;
      color: var(--primary-text-color);
    }

    .discovery-icon {
      flex-shrink: 0;
      width: 1rem;
      text-align: center;
    }

    .discovery-icon.found {
      color: var(--success-color, #4caf50);
    }

    .discovery-icon.warning {
      color: var(--warning-color, #ff9800);
    }

    .discovery-icon.missing-optional {
      color: var(--disabled-text-color);
    }

    .discovery-detail {
      color: var(--secondary-text-color);
      font-size: 0.75rem;
    }

    .advanced {
      border-top: 1px solid var(--divider-color);
      padding-top: 8px;
    }

    .advanced summary {
      cursor: pointer;
      font-size: 0.875rem;
      font-weight: 600;
      color: var(--primary-text-color);
      padding: 4px 0;
    }

    .advanced-content {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding-top: 12px;
    }

    input[type="text"],
    input[type="number"],
    select,
    textarea {
      width: 100%;
      box-sizing: border-box;
      padding: 8px;
      border-radius: 8px;
      border: 1px solid var(--divider-color);
      background: transparent;
      color: var(--primary-text-color);
    }

    .checkbox-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .checkbox-row label {
      color: var(--primary-text-color);
    }
  `;
Lt([
  _({ attribute: !1 })
], et.prototype, "hass", 2);
Lt([
  S()
], et.prototype, "_config", 2);
Lt([
  S()
], et.prototype, "_advancedOpen", 2);
et = Lt([
  L(`${Qt}-editor`)
], et);
const yt = q`
  :host {
    display: block;
  }

  ha-card {
    border-radius: var(--ha-card-border-radius, 12px);
    background: var(--ha-card-background, var(--card-background-color, #1c1c1c));
    color: var(--primary-text-color, #fff);
    box-shadow: var(--ha-card-box-shadow, none);
  }

  .card {
    position: relative;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
    --dry-color: #e6c84a;
    --fan-color: #4db6ac;
  }

  .card-version {
    position: absolute;
    right: 10px;
    bottom: 6px;
    font-size: 0.62rem;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.03em;
    color: var(--secondary-text-color);
    opacity: 0.55;
    pointer-events: none;
    user-select: none;
  }

  .title {
    font-size: 1rem;
    font-weight: 500;
    color: var(--primary-text-color);
    text-align: center;
  }

  .error {
    color: var(--error-color, #f44336);
    padding: 12px;
    border: 1px solid var(--error-color, #f44336);
    border-radius: 8px;
    font-size: 0.875rem;
  }

  .warning {
    color: var(--secondary-text-color);
    font-size: 0.75rem;
    text-align: center;
  }

  .controls-row {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  .dial-section {
    position: relative;
    width: 100%;
    max-width: 320px;
    margin: 0 auto;
  }

  .dial-controls {
    position: absolute;
    left: 50%;
    bottom: 11%;
    transform: translateX(-50%);
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }

  .dial-controls.fan .timer-button.active {
    border-color: color-mix(in srgb, var(--fan-color, #4db6ac) 75%, transparent);
    background: color-mix(in srgb, var(--fan-color, #4db6ac) 28%, transparent);
    color: var(--fan-color, #4db6ac);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--fan-color, #4db6ac) 35%, transparent);
  }

  .dial-controls.fan .timer-button.active .timer-countdown {
    color: color-mix(in srgb, var(--fan-color, #4db6ac) 88%, var(--primary-text-color));
  }

  .secondary-status {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 0.75rem;
    color: var(--secondary-text-color);
    text-align: center;
  }

  button {
    min-width: 42px;
    min-height: 42px;
    border-radius: 50%;
    border: 1px solid var(--divider-color, rgba(255, 255, 255, 0.12));
    background: transparent;
    color: var(--primary-text-color);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 1.1rem;
    transition:
      background-color 0.15s ease,
      border-color 0.15s ease;
  }

  button:hover:not(:disabled) {
    background: color-mix(in srgb, var(--primary-color, #03a9f4) 12%, transparent);
  }

  button:focus-visible {
    outline: 2px solid var(--primary-color, #03a9f4);
    outline-offset: 2px;
  }

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    color: var(--disabled-text-color, rgba(255, 255, 255, 0.38));
  }

  .power-button {
    border-color: color-mix(
      in srgb,
      var(--secondary-text-color, #888) 55%,
      transparent
    );
    color: var(--secondary-text-color);
  }

  .power-button.on {
    border-color: color-mix(in srgb, var(--heat-color, #f0884a) 65%, transparent);
    background: color-mix(in srgb, var(--heat-color, #f0884a) 22%, transparent);
    color: var(--primary-text-color);
  }

  .power-button.on.dry {
    border-color: color-mix(in srgb, var(--dry-color, #e6c84a) 65%, transparent);
    background: color-mix(in srgb, var(--dry-color, #e6c84a) 22%, transparent);
  }

  .power-button.on.fan {
    border-color: color-mix(in srgb, var(--fan-color, #4db6ac) 65%, transparent);
    background: color-mix(in srgb, var(--fan-color, #4db6ac) 22%, transparent);
  }

  .fan-mode-button.active {
    border-color: color-mix(in srgb, var(--fan-color, #4db6ac) 70%, transparent);
    background: color-mix(in srgb, var(--fan-color, #4db6ac) 22%, transparent);
    color: var(--fan-color, #4db6ac);
  }

  .fan-mode-button svg {
    width: 18px;
    height: 18px;
    display: block;
  }

  .timer-button {
    flex-shrink: 0;
  }

  .timer-button svg {
    width: 18px;
    height: 18px;
    display: block;
    flex-shrink: 0;
  }

  .timer-button.active {
    border-color: color-mix(in srgb, var(--primary-color, #03a9f4) 70%, transparent);
    background: color-mix(in srgb, var(--primary-color, #03a9f4) 22%, transparent);
    color: var(--primary-color, #03a9f4);
  }

  .timer-button.active.armed {
    min-width: auto;
    border-radius: 999px;
    padding: 0 11px 0 9px;
    gap: 7px;
    border-width: 2px;
    border-color: var(--primary-color, #03a9f4);
    background: color-mix(in srgb, var(--primary-color, #03a9f4) 30%, transparent);
    color: var(--primary-color, #03a9f4);
    box-shadow: 0 0 0 2px
      color-mix(in srgb, var(--primary-color, #03a9f4) 28%, transparent);
  }

  .timer-button.active.armed svg {
    width: 20px;
    height: 20px;
  }

  .timer-countdown {
    font-size: 0.72rem;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.03em;
    line-height: 1;
    opacity: 0.82;
    color: color-mix(
      in srgb,
      var(--primary-color, #03a9f4) 75%,
      var(--secondary-text-color)
    );
  }

  .shutoff-active-strip {
    margin: -10px 0 0;
    text-align: center;
    font-size: 0.68rem;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.04em;
    color: var(--secondary-text-color);
    opacity: 0.72;
  }

  .boost-button {
    min-width: auto;
    border-radius: 999px;
    padding: 0 16px;
    gap: 8px;
    font-size: 0.875rem;
  }

  .boost-button.active {
    background: color-mix(in srgb, var(--primary-color, #03a9f4) 18%, transparent);
    border-color: var(--primary-color, #03a9f4);
  }

  .boost-button.switch-mode {
    border-color: color-mix(in srgb, var(--dry-color, #e6c84a) 65%, transparent);
    color: var(--dry-color, #e6c84a);
  }

  .boost-extend {
    font-variant-numeric: tabular-nums;
  }

  .boost-cancel {
    font-size: 1.5rem;
    line-height: 1;
    color: var(--primary-text-color);
  }

  .fan-section {
    margin-top: -4px;
  }

  .fan-row {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .fan-row fan-slider {
    flex: 1;
    min-width: 0;
  }

  .fan-rec {
    flex-shrink: 0;
    font-size: 0.6875rem;
    color: var(--secondary-text-color);
    white-space: nowrap;
  }

  .auto-toggle {
    flex-shrink: 0;
    min-width: auto;
    min-height: 32px;
    height: 32px;
    border-radius: 999px;
    padding: 0 10px;
    font-size: 0.75rem;
  }

  .auto-toggle.active {
    background: color-mix(in srgb, var(--primary-color, #03a9f4) 18%, transparent);
    border-color: var(--primary-color, #03a9f4);
  }

  @media (prefers-reduced-motion: reduce) {
    * {
      transition: none !important;
      animation: none !important;
    }
  }
`, Xe = q`
  :host {
    --dial-track: var(--divider-color, rgba(255, 255, 255, 0.12));
    display: block;
    width: 100%;
  }

  .dial-wrap {
    --heat-color: #f0884a;
    --cool-color: #5a9ae8;
    --boost-heat-color: #c4351a;
    --boost-cool-color: #9ed2ff;
    --dry-color: #e6c84a;
    --fan-color: #4db6ac;
    width: 100%;
    margin: 0 auto;
    aspect-ratio: 1;
    position: relative;
  }

  .dial-wrap.subdued {
    --heat-color: color-mix(
      in srgb,
      var(--secondary-text-color, #888) 82%,
      #c86b3a 18%
    );
    --cool-color: color-mix(
      in srgb,
      var(--secondary-text-color, #888) 82%,
      #4a78b8 18%
    );
  }

  svg {
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .track {
    fill: none;
    stroke: var(--dial-track);
    stroke-width: 10;
    stroke-linecap: round;
  }

  .arc-heat {
    fill: none;
    stroke: var(--heat-color);
    stroke-linecap: round;
    opacity: 0.48;
    transition:
      opacity 0.2s ease,
      stroke 0.2s ease,
      stroke-width 0.2s ease;
  }

  .arc-heat.base {
    stroke-width: 10;
  }

  .arc-heat.base.active {
    opacity: 0.72;
  }

  .arc-heat.remaining {
    stroke-width: 14;
    opacity: 1;
  }

  .arc-heat.remaining.strong {
    opacity: 1;
    stroke-width: 16;
  }

  .arc-heat.boost {
    stroke: var(--boost-heat-color);
    stroke-width: 16;
    opacity: 1;
    stroke-dasharray: 5 4;
    stroke-linecap: round;
  }

  .arc-cool {
    fill: none;
    stroke: var(--cool-color);
    stroke-linecap: round;
    opacity: 0.48;
    transition:
      opacity 0.2s ease,
      stroke 0.2s ease,
      stroke-width 0.2s ease;
  }

  .arc-cool.base {
    stroke-width: 10;
  }

  .arc-cool.base.active {
    opacity: 0.72;
  }

  .arc-cool.remaining {
    stroke-width: 14;
    opacity: 1;
  }

  .arc-cool.remaining.strong {
    opacity: 1;
    stroke-width: 16;
  }

  .arc-cool.boost {
    stroke: var(--boost-cool-color);
    stroke-width: 16;
    opacity: 1;
    stroke-dasharray: 5 4;
    stroke-linecap: round;
  }

  .arc-dry {
    fill: none;
    stroke: var(--dry-color);
    stroke-width: 12;
    stroke-linecap: round;
    opacity: 0.88;
  }

  .arc-fan {
    fill: none;
    stroke: var(--fan-color);
    stroke-width: 12;
    stroke-linecap: round;
    opacity: 0.88;
  }

  .subdued .arc-heat,
  .subdued .arc-cool {
    opacity: 0.16;
  }

  .subdued .knob-heat,
  .subdued .knob-cool {
    opacity: 0.45;
  }

  .knob {
    fill: var(--ha-card-background, var(--card-background-color, #1c1c1c));
    stroke-width: 3;
    pointer-events: none;
  }

  .knob.dragging {
    stroke-width: 4;
  }

  .knob-hit:disabled,
  .knob-hit[aria-disabled="true"] {
    cursor: not-allowed;
    pointer-events: none;
  }

  .knob-heat {
    stroke: var(--heat-color);
    transition:
      stroke 0.2s ease,
      opacity 0.2s ease,
      stroke-width 0.2s ease;
  }

  .knob-cool {
    stroke: var(--cool-color);
    transition:
      stroke 0.2s ease,
      opacity 0.2s ease,
      stroke-width 0.2s ease;
  }

  .current-dot {
    fill: #ffffff;
    filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.45));
  }

  .boost-cap {
    pointer-events: none;
  }

  .boost-cap.heat {
    fill: var(--boost-heat-color);
  }

  .boost-cap.cool {
    fill: var(--boost-cool-color);
  }

  .center {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    pointer-events: none;
    padding: 24% 18%;
  }

  .state-label {
    font-size: 0.8125rem;
    color: var(--secondary-text-color);
    margin-bottom: 4px;
  }

  .state-label.heating {
    color: var(--heat-color);
    font-weight: 500;
  }

  .state-label.cooling {
    color: var(--cool-color);
    font-weight: 500;
  }

  .state-label.drying {
    color: var(--dry-color);
    font-weight: 500;
  }

  .state-label.fan {
    color: var(--fan-color);
    font-weight: 500;
  }

  .temperature {
    display: flex;
    align-items: flex-start;
    line-height: 1;
    color: var(--primary-text-color);
  }

  .temp-int {
    font-size: clamp(2rem, 8vw, 3rem);
    font-weight: 300;
  }

  .temp-dec {
    font-size: clamp(1rem, 4vw, 1.5rem);
    margin-top: 0.2em;
    opacity: 0.9;
  }

  .temp-unit {
    font-size: 0.75rem;
    margin-left: 2px;
    margin-top: 0.35em;
    color: var(--secondary-text-color);
  }

  .range {
    margin-top: 8px;
    font-size: 0.8125rem;
    color: var(--secondary-text-color);
  }

  .humidity {
    margin-top: 6px;
    font-size: 0.8125rem;
    color: var(--secondary-text-color);
    font-variant-numeric: tabular-nums;
  }

  .range-heat.active,
  .range-cool.active {
    font-weight: 500;
  }

  .range-heat.active {
    color: var(--heat-color);
  }

  .range-cool.active {
    color: var(--cool-color);
  }
`, Qi = q`
  :host {
    display: block;
  }

  .slider {
    position: relative;
    height: 28px;
    display: flex;
    align-items: center;
    touch-action: none;
  }

  .track-bg {
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 3px;
    margin-top: -1.5px;
    border-radius: 999px;
    background: var(--divider-color, rgba(255, 255, 255, 0.12));
  }

  .track-fill {
    position: absolute;
    left: 0;
    top: 50%;
    height: 3px;
    margin-top: -1.5px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--primary-color, #03a9f4) 65%, transparent);
    pointer-events: none;
  }

  .steps {
    position: relative;
    display: flex;
    justify-content: space-between;
    width: 100%;
    z-index: 1;
  }

  .step {
    width: 28px;
    height: 28px;
    border: none;
    background: transparent;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
  }

  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 2px solid var(--divider-color, rgba(255, 255, 255, 0.28));
    background: var(--ha-card-background, var(--card-background-color, #1c1c1c));
    box-sizing: border-box;
    transition:
      transform 0.15s ease,
      border-color 0.15s ease,
      background-color 0.15s ease;
  }

  .step.active .dot {
    width: 14px;
    height: 14px;
    border-color: var(--primary-color, #03a9f4);
    background: var(--primary-color, #03a9f4);
    box-shadow: 0 0 0 2px
      color-mix(in srgb, var(--primary-color, #03a9f4) 22%, transparent);
  }

  .step.readonly {
    cursor: default;
  }

  .step:focus-visible {
    outline: 2px solid var(--primary-color, #03a9f4);
    outline-offset: 2px;
    border-radius: 50%;
  }
`;
var tn = Object.defineProperty, en = Object.getOwnPropertyDescriptor, nt = (t, e, i, n) => {
  for (var o = n > 1 ? void 0 : n ? en(e, i) : e, r = t.length - 1, s; r >= 0; r--)
    (s = t[r]) && (o = (n ? s(e, i, o) : s(o)) || o);
  return n && o && tn(e, i, o), o;
};
let F = class extends A {
  constructor() {
    super(...arguments), this.active = !1, this.disabled = !1, this.hasCancel = !1, this.remaining = null, this.switchMode = !1;
  }
  render() {
    if (this.switchMode)
      return f`
        <button
          class="boost-button switch-mode"
          type="button"
          ?disabled=${this.disabled}
          aria-label="Switch mode"
          @click=${this._handleSwitchModeClick}
        >
          <span>Switch Mode</span>
        </button>
      `;
    if (this.active) {
      const t = this.remaining ?? "Boost", e = this.remaining ? `Boost remaining ${this.remaining}. Click to extend.` : "Extend boost";
      return f`
        <button
          class="boost-button active boost-extend"
          type="button"
          ?disabled=${this.disabled}
          aria-label=${e}
          @click=${this._handleClick}
        >
          <span aria-live="polite">${t}</span>
        </button>
        ${this.hasCancel ? f`
                <button
                  class="boost-cancel"
                  type="button"
                  ?disabled=${this.disabled}
                  aria-label="Cancel boost"
                  @click=${this._handleCancelClick}
                >
                  ×
                </button>
              ` : h}
      `;
    }
    return f`
      <button
        class="boost-button"
        type="button"
        ?disabled=${this.disabled}
        aria-label="Start boost"
        aria-pressed="false"
        @click=${this._handleClick}
      >
        <span>Boost</span>
      </button>
    `;
  }
  _handleClick(t) {
    t.preventDefault(), this.dispatchEvent(
      new CustomEvent("boost-press", { bubbles: !0, composed: !0 })
    );
  }
  _handleSwitchModeClick(t) {
    t.preventDefault(), this.dispatchEvent(
      new CustomEvent("switch-mode", { bubbles: !0, composed: !0 })
    );
  }
  _handleCancelClick(t) {
    t.preventDefault(), t.stopPropagation(), this.dispatchEvent(
      new CustomEvent("boost-cancel", { bubbles: !0, composed: !0 })
    );
  }
};
F.styles = [
  yt,
  q`
      :host {
        display: inline-flex;
        align-items: center;
        gap: 10px;
      }
    `
];
nt([
  _({ type: Boolean })
], F.prototype, "active", 2);
nt([
  _({ type: Boolean })
], F.prototype, "disabled", 2);
nt([
  _({ type: Boolean })
], F.prototype, "hasCancel", 2);
nt([
  _({ type: String })
], F.prototype, "remaining", 2);
nt([
  _({ type: Boolean })
], F.prototype, "switchMode", 2);
F = nt([
  L("boost-button")
], F);
const nn = 300 * 1e3, on = 480 * 60 * 1e3, pt = on / 6e4, xe = nn / 6e4, rn = /* @__PURE__ */ new Set([
  "",
  "unknown",
  "unavailable",
  "1970-01-01 00:00:00"
]);
function it(t) {
  const e = Math.max(0, Math.min(pt, t));
  if (e < xe) return 0;
  const i = Math.round(e / 5) * 5;
  return Math.max(xe, Math.min(pt, i));
}
function sn(t) {
  return it(Math.round(t / 6e4));
}
function an(t) {
  return it(t) * 6e4;
}
function ln(t) {
  const i = it(t) / pt;
  return w + i * vt;
}
function cn(t) {
  const n = (Math.max(w, Math.min(B, t)) - w) / vt * pt;
  return it(n);
}
function Ae(t) {
  const e = Math.floor(t / 60), i = t % 60;
  return `${e}:${i.toString().padStart(2, "0")}`;
}
function un(t) {
  if (!t || rn.has(t.trim())) return null;
  const e = Date.parse(t.replace(" ", "T"));
  return Number.isFinite(e) ? e : null;
}
function O(t, e = Date.now()) {
  return Math.max(0, t - e);
}
function dn(t, e = Date.now()) {
  const i = t - e;
  if (i <= 0) return null;
  const n = Math.floor(i / 1e3), o = Math.floor(n / 3600), r = Math.floor(n % 3600 / 60), s = n % 60;
  return o > 0 ? `${o}:${r.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}` : `${r}:${s.toString().padStart(2, "0")}`;
}
function hn(t, e = Date.now()) {
  const i = t - e;
  if (i <= 0) return null;
  const n = Math.floor(i / 36e5), o = Math.floor(i % 36e5 / 6e4);
  return `${n}:${o.toString().padStart(2, "0")}`;
}
function fn(t) {
  return t ? un(t.state) : null;
}
function pn(t) {
  const e = t.trim().split(":").map((i) => Number(i));
  if (e.some((i) => !Number.isFinite(i))) return null;
  if (e.length === 3) {
    const [i, n, o] = e;
    return (i * 3600 + n * 60 + o) * 1e3;
  }
  if (e.length === 2) {
    const [i, n] = e;
    return (i * 60 + n) * 1e3;
  }
  return null;
}
function _n(t, e = Date.now()) {
  if (!t || t.state !== "active") return null;
  const i = t.attributes?.finishes_at;
  if (typeof i == "string" && i.trim()) {
    const o = Date.parse(i);
    if (Number.isFinite(o)) return o;
  }
  const n = t.attributes?.remaining;
  if (typeof n == "string" && n.includes(":")) {
    const o = pn(n);
    if (o !== null) return e + o;
  }
  return null;
}
function Se(t) {
  return sn(t);
}
function It(t) {
  return t.climateOn || t.dryActive || t.operatingState === "fan";
}
function mn(t) {
  if (!t || t === "unavailable" || t === "unknown")
    return "unknown";
  const e = t.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return {
    off: "off",
    idle: "idle",
    boost: "boost_heating",
    boost_heating: "boost_heating",
    maintain: "maintain_heating",
    maintain_heating: "maintain_heating",
    boost_cooling: "boost_cooling",
    maintain_cooling: "maintain_cooling"
  }[e] ?? "unknown";
}
function zt(t, e) {
  return e?.[t] ?? Ui[t];
}
function Z(t) {
  return t ? t.state !== "unavailable" && t.state !== "unknown" : !1;
}
function g(t, e) {
  if (!(!t || !e))
    return t.states[e];
}
function k(t) {
  if (typeof t == "number" && Number.isFinite(t)) return t;
  if (typeof t == "string" && t.trim() !== "") {
    const e = Number(t);
    return Number.isFinite(e) ? e : null;
  }
  return null;
}
function oe(t) {
  return t.toString().includes(".") ? t.toString().split(".")[1]?.length ?? 0 : 0;
}
function P(t, e) {
  const i = oe(e), n = Math.round(t / e) * e;
  return Number(n.toFixed(i));
}
function Kt(t, e) {
  const i = oe(e), n = Math.ceil(t / e - Number.EPSILON) * e;
  return Number(n.toFixed(i));
}
function Wt(t, e) {
  const i = oe(e), n = Math.floor(t / e + Number.EPSILON) * e;
  return Number(n.toFixed(i));
}
function lt(t, e, i) {
  return Math.max(e, Math.min(t, i));
}
function Ee(t, e, i, n, o, r) {
  let s = lt(t, i, n), a = lt(e, i, n);
  return a - s < r && (a = Kt(s + r, o), a > n && (a = P(n, o), s = Wt(a - r, o), s = Math.max(i, s))), {
    targetLow: lt(s, i, n),
    targetHigh: lt(a, i, n)
  };
}
function vn(t) {
  if (!t || t === "unavailable" || t === "unknown")
    return "unknown";
  const e = t.trim().toLowerCase();
  return {
    off: "off",
    idle: "idle",
    heating: "maintain_heating",
    cooling: "maintain_cooling"
  }[e] ?? "unknown";
}
function gn(t) {
  if (!t) return "Unknown";
  const e = t.trim().toLowerCase();
  return {
    off: "Off",
    idle: "Idle",
    heating: "Heating",
    cooling: "Cooling"
  }[e] ?? "Unknown";
}
function Ht(t) {
  return "usesHvacActionFallback" in t ? we(t) : t.fan_options?.length ? t.fan_options : we(Dt(void 0, t));
}
function St(t, e) {
  return e ? t.find(
    (n) => n.value.toLowerCase() === e.toLowerCase()
  )?.label ?? e : "—";
}
function yn(t) {
  if (!t || !Z(t) || t.state === "idle" || t.state === "paused")
    return null;
  const e = t.attributes.finishes_at;
  if (typeof e != "string")
    return t.state === "active" ? "Active" : null;
  const n = new Date(e).getTime() - Date.now();
  if (n <= 0) return "0:00";
  const o = Math.ceil(n / 1e3), r = Math.floor(o / 60), s = o % 60;
  return `${r}:${s.toString().padStart(2, "0")}`;
}
function Ye(t) {
  const e = [];
  Pt(t) || e.push("Missing required configuration: entity");
  const n = Ht(t);
  new Set(n.map((a) => a.value.toLowerCase())).size !== n.length && e.push("fan_options contains duplicate values");
  const r = !!t.fan_auto_entity, s = !!t.fan_override_entity;
  return r !== s && (r || s) && e.push(
    "fan_auto_entity and fan_override_entity must both be configured together"
  ), e;
}
function bn(t, e) {
  const i = [], n = [];
  if (!t) return { errors: i, warnings: n };
  const o = g(t, e.entity);
  if (!o)
    i.push(`Climate entity not found: ${e.entity}`);
  else if (!Z(o))
    i.push(`Climate entity unavailable: ${e.entity}`);
  else {
    const l = k(o.attributes.target_temp_low), c = k(o.attributes.target_temp_high);
    (typeof o.attributes.hvac_mode == "string" ? o.attributes.hvac_mode : o.state) !== ee && (l === null || c === null) && i.push("Climate entity does not expose target_temp_low/high");
  }
  if (!Qe(t, e).active)
    if (e.usesHvacActionFallback)
      n.push(
        "Boost/Maintain feedback requires an operating-state sensor; using climate hvac_action instead"
      );
    else {
      const l = g(t, e.operating_state_entity);
      l ? Z(l) || i.push(
        `Operating state entity unavailable: ${e.operating_state_entity}`
      ) : i.push(
        `Operating state entity not found: ${e.operating_state_entity}`
      );
    }
  const s = [
    { id: e.temperature_entity, label: "Temperature sensor" },
    { id: e.boost_timer_entity, label: "Boost timer" },
    { id: e.boost_script_entity, label: "Boost script" },
    { id: e.boost_active_entity, label: "Boost active" },
    { id: e.dry_entity, label: "Dry mode" },
    { id: e.humidity_entity, label: "Humidity sensor" }
  ];
  for (const { id: l, label: c } of s) {
    if (!l) continue;
    const d = g(t, l);
    d && !Z(d) && n.push(`${c} references an unavailable entity: ${l}`);
  }
  const a = Ht(e);
  if (e.fan_override_entity) {
    const l = g(t, e.fan_override_entity);
    if (l && Z(l)) {
      const c = l.attributes.options;
      if (Array.isArray(c))
        for (const d of a)
          c.some(
            (u) => String(u).toLowerCase() === d.value.toLowerCase()
          ) || n.push(`Unsupported fan option in override entity: ${d.value}`);
    }
  }
  return { errors: i, warnings: n };
}
function $n(t, e) {
  const i = g(t, e.entity), n = g(t, e.temperature_entity), o = k(n?.state), r = k(i?.attributes.current_temperature), s = o ?? r, a = k(i?.attributes.target_temp_low), l = k(i?.attributes.target_temp_high), c = k(i?.attributes.min_temp) ?? Li, d = k(i?.attributes.max_temp) ?? Hi, u = e.target_step ?? k(i?.attributes.target_temp_step) ?? ie, p = typeof i?.attributes.hvac_mode == "string" ? i.attributes.hvac_mode : i?.state ?? null;
  return {
    current: s,
    targetLow: a,
    targetHigh: l,
    minTemp: c,
    maxTemp: d,
    step: u,
    hvacMode: p,
    isOn: p !== null && p !== "off"
  };
}
function Ze(t, e, i, n) {
  if (t.targetLow === null || t.targetHigh === null) return null;
  const { minTemp: o, maxTemp: r, step: s } = t, a = lt(P(i, s), o, r);
  if (e === "low") {
    let p = a;
    const m = P(t.targetHigh, s), x = Kt(p + n, s);
    let v = Math.max(m, x);
    return v > r && (v = P(r, s), p = Wt(v - n, s), p = Math.max(o, p)), Ee(
      p,
      v,
      o,
      r,
      s,
      n
    );
  }
  let l = a;
  const c = P(t.targetLow, s), d = Wt(l - n, s);
  let u = Math.min(c, d);
  return u < o && (u = P(o, s), l = Kt(u + n, s), l = Math.min(r, l)), Ee(
    u,
    l,
    o,
    r,
    s,
    n
  );
}
function wn(t, e, i, n) {
  if (t.targetLow === null || t.targetHigh === null) return null;
  const o = e === "low" ? t.targetLow + i : t.targetHigh + i;
  return Ze(t, e, o, n);
}
function xn(t, e) {
  const i = Ht(e), n = g(t, e.fan_auto_entity), o = g(t, e.fan_override_entity), r = g(t, e.effective_fan_entity), s = g(t, e.recommended_fan_entity), a = !!(e.fan_auto_entity && e.fan_override_entity), l = !!(!a && e.fan_override_entity);
  if (!a && !l)
    return {
      available: !1,
      isAuto: !1,
      manualValue: null,
      effectiveValue: null,
      recommendedValue: null,
      displayLabel: "",
      sliderIndex: 0,
      readOnly: !0,
      usesSimplifiedModel: !1
    };
  const c = Je(t, e).active;
  if (a) {
    const v = n?.state === "on", b = o?.state ?? null, $ = r?.state ?? s?.state ?? b, X = s?.state ?? null, R = v ? $ ?? X : b ?? $, xt = v ? `Auto · ${St(i, R)}` : `Manual · ${St(i, R)}`, rt = Math.max(
      0,
      i.findIndex(
        (Ut) => Ut.value.toLowerCase() === String(R).toLowerCase()
      )
    );
    return {
      available: !0,
      isAuto: v,
      manualValue: b,
      effectiveValue: $,
      recommendedValue: X,
      displayLabel: xt,
      sliderIndex: rt === -1 ? 0 : rt,
      readOnly: c,
      usesSimplifiedModel: !1
    };
  }
  const d = o?.state ?? null, u = d?.toLowerCase() === Ve || d?.toLowerCase() === "automatic", p = u ? r?.state ?? s?.state ?? i[0]?.value ?? null : d, m = u ? `Auto · ${St(i, p)}` : `Manual · ${St(i, p)}`, x = Math.max(
    0,
    i.findIndex(
      (v) => v.value.toLowerCase() === String(p).toLowerCase()
    )
  );
  return {
    available: !0,
    isAuto: u,
    manualValue: d,
    effectiveValue: r?.state ?? null,
    recommendedValue: s?.state ?? null,
    displayLabel: m,
    sliderIndex: x === -1 ? 0 : x,
    readOnly: c,
    usesSimplifiedModel: !0
  };
}
function An(t, e, i = Date.now()) {
  const n = e.shutoff_expires_epoch_entity;
  if (n) {
    const s = k(g(t, n)?.state);
    if (s !== null && s > 0) {
      const a = Math.round(s * 1e3);
      if (O(a, i) > 0) return a;
    }
  }
  const o = fn(g(t, e.shutoff_expires_entity));
  if (o !== null && O(o, i) > 0)
    return o;
  const r = _n(
    g(t, e.shutoff_timer_entity),
    i
  );
  return r !== null && O(r, i) > 0 ? r : o ?? r;
}
function Sn(t, e) {
  return !t || !e.shutoff_confirm_script_entity || !e.shutoff_expires_entity ? !1 : !!(g(t, e.shutoff_confirm_script_entity) && g(t, e.shutoff_expires_entity));
}
function En(t, e) {
  const i = !!(e.shutoff_confirm_script_entity && e.shutoff_expires_entity), n = i && Sn(t, e), o = An(t, e), r = n && o !== null && O(o) > 0;
  return {
    available: i,
    backendReady: n,
    active: r,
    expiresAtMs: o,
    remainingLabel: r && o !== null ? dn(o) : null,
    hasCancel: !!e.shutoff_cancel_script_entity
  };
}
function Je(t, e) {
  const i = !!e.boost_script_entity, n = g(t, e.boost_active_entity), o = g(t, e.boost_timer_entity), r = n?.state === "on" || o?.state === "active";
  return {
    available: i,
    active: r,
    remaining: e.show_countdown === !1 ? null : yn(o),
    hasCancel: !!e.boost_cancel_script_entity
  };
}
function Qe(t, e) {
  return !e.dry_entity ? { configured: !1, active: !1 } : {
    configured: !0,
    active: g(t, e.dry_entity)?.state === "on"
  };
}
function Cn(t, e) {
  if (!!!e.humidity_entity)
    return { configured: !1, value: null };
  const n = g(t, e.humidity_entity);
  return Z(n) ? {
    configured: !0,
    value: k(n?.state)
  } : { configured: !0, value: null };
}
function kn(t) {
  return t === null || !Number.isFinite(t) ? "—%" : `${Math.round(t)}%`;
}
function T(t, e) {
  const i = Dt(t, e), n = Ye(i), o = bn(t, i), r = Qe(t, i), s = Cn(t, i), a = $n(t, i);
  let l, c;
  if (r.active)
    l = "dry", c = zt("dry", i.state_map);
  else if (a.hvacMode === ee)
    l = "fan", c = zt("fan", i.state_map);
  else if (i.usesHvacActionFallback) {
    const d = g(t, i.entity), u = typeof d?.attributes.hvac_action == "string" ? d.attributes.hvac_action : void 0;
    l = vn(u), c = gn(u);
  } else {
    const d = g(t, i.operating_state_entity);
    l = mn(d?.state), c = zt(l, i.state_map);
  }
  return {
    title: Vi(t, e, i.entity),
    operatingState: l,
    operatingLabel: c,
    climate: a,
    fan: xn(t, i),
    boost: Je(t, i),
    shutoff: En(t, i),
    dry: r,
    humidity: s,
    errors: [...n, ...o.errors],
    warnings: o.warnings
  };
}
function ut(t, e, i) {
  const n = (t - e) / (i - e), o = Math.max(0, Math.min(1, n));
  return w + o * vt;
}
function re(t) {
  let e = t;
  for (; e < w; ) e += 360;
  for (; e > B; ) e -= 360;
  if (e >= w && e <= B)
    return e;
  const i = (t % 360 + 360) % 360, n = Math.abs(i - w), o = Math.abs(i - (B - 360));
  return n <= o ? w : B;
}
function Mn(t, e, i) {
  const o = (re(t) - w) / vt;
  return e + o * (i - e);
}
function Tn(t, e, i, n) {
  if (i.targetLow === null || i.targetHigh === null) return null;
  const o = Mn(t, i.minTemp, i.maxTemp), r = P(o, i.step);
  return Ze(i, e, r, n);
}
function On(t) {
  return {
    currentAngle: t.current === null ? null : ut(t.current, t.minTemp, t.maxTemp),
    lowAngle: t.targetLow === null ? null : ut(t.targetLow, t.minTemp, t.maxTemp),
    highAngle: t.targetHigh === null ? null : ut(t.targetHigh, t.minTemp, t.maxTemp),
    startAngle: w,
    endAngle: B
  };
}
function ti(t) {
  switch (t) {
    case "boost_heating":
    case "maintain_heating":
      return "heat";
    case "boost_cooling":
    case "maintain_cooling":
      return "cool";
    case "dry":
      return "dry";
    case "fan":
      return "fan";
    default:
      return "neutral";
  }
}
function ei(t) {
  return t === "boost_heating" || t === "maintain_heating";
}
function ii(t) {
  return t === "boost_cooling" || t === "maintain_cooling";
}
function Ce(t, e, i) {
  return i - e < t.step / 2 ? null : {
    start: ut(e, t.minTemp, t.maxTemp),
    end: ut(i, t.minTemp, t.maxTemp)
  };
}
function Pn(t, e, i) {
  if (!i || t.targetLow === null || t.targetHigh === null) return null;
  const { minTemp: n, maxTemp: o, step: r } = t;
  if (ei(e)) {
    const s = t.targetLow, a = Math.min(
      o,
      t.targetHigh,
      P(s + ye, r)
    );
    return a <= s ? null : {
      kind: "heat",
      originalTarget: s,
      boostedTarget: a,
      knobClimate: t,
      segment: Ce(t, s, a)
    };
  }
  if (ii(e)) {
    const s = t.targetHigh, a = Math.max(
      n,
      t.targetLow,
      P(s - ye, r)
    );
    return a >= s ? null : {
      kind: "cool",
      originalTarget: s,
      boostedTarget: a,
      knobClimate: t,
      segment: Ce(t, a, s)
    };
  }
  return null;
}
function Dn(t, e, i = null) {
  const { startAngle: n, endAngle: o, currentAngle: r, lowAngle: s, highAngle: a } = t;
  let l = null, c = null, d = null, u = null;
  const p = r !== null && s !== null && r < s && (ei(e) || i === "low");
  s !== null && (p ? (l = { start: n, end: r }, c = { start: r, end: s }) : l = { start: n, end: s });
  const m = r !== null && a !== null && r > a && (ii(e) || i === "high");
  return a !== null && (m ? (u = { start: a, end: r }, d = { start: r, end: o }) : d = { start: a, end: o }), { heatBase: l, heatRemaining: c, coolBase: d, coolRemaining: u };
}
function Ln(t) {
  return t.power_on_mode ?? te;
}
function Hn(t) {
  return t.minimum_target_separation ?? ne;
}
function Un(t) {
  switch (t) {
    case "off":
      return {
        warmActive: !1,
        coolActive: !1,
        warmStrong: !1,
        coolStrong: !1,
        subdued: !0
      };
    case "idle":
      return {
        warmActive: !0,
        coolActive: !0,
        warmStrong: !1,
        coolStrong: !1,
        subdued: !1
      };
    case "boost_heating":
      return {
        warmActive: !0,
        coolActive: !1,
        warmStrong: !0,
        coolStrong: !1,
        subdued: !1
      };
    case "maintain_heating":
      return {
        warmActive: !0,
        coolActive: !1,
        warmStrong: !1,
        coolStrong: !1,
        subdued: !1
      };
    case "boost_cooling":
      return {
        warmActive: !1,
        coolActive: !0,
        warmStrong: !1,
        coolStrong: !0,
        subdued: !1
      };
    case "maintain_cooling":
      return {
        warmActive: !1,
        coolActive: !0,
        warmStrong: !1,
        coolStrong: !1,
        subdued: !1
      };
    case "dry":
    case "fan":
      return {
        warmActive: !1,
        coolActive: !1,
        warmStrong: !1,
        coolStrong: !1,
        subdued: !1
      };
    default:
      return {
        warmActive: !0,
        coolActive: !0,
        warmStrong: !1,
        coolStrong: !1,
        subdued: !1
      };
  }
}
var Bn = Object.defineProperty, Fn = Object.getOwnPropertyDescriptor, ot = (t, e, i, n) => {
  for (var o = n > 1 ? void 0 : n ? Fn(e, i) : e, r = t.length - 1, s; r >= 0; r--)
    (s = t[r]) && (o = (n ? s(e, i, o) : s(o)) || o);
  return n && o && Bn(e, i, o), o;
};
function J(t, e, i, n) {
  const o = n * Math.PI / 180;
  return {
    x: t + i * Math.cos(o),
    y: e + i * Math.sin(o)
  };
}
function ke(t, e, i, n, o) {
  const r = J(t, e, i, n), s = J(t, e, i, o), a = o - n > 180 ? 1 : 0;
  return `M ${r.x} ${r.y} A ${i} ${i} 0 ${a} 1 ${s.x} ${s.y}`;
}
function Nn(t, e, i) {
  const n = t.getBoundingClientRect(), o = (e - n.left) / n.width * 200, r = (i - n.top) / n.height * 200, s = Math.atan2(r - 100, o - 100) * 180 / Math.PI;
  return re(s);
}
let N = class extends A {
  constructor() {
    super(...arguments), this.minimumTargetSeparation = 2, this.disabled = !1, this._dragTarget = null, this._preview = null, this._handlePointerMove = (t) => {
      this._dragTarget && this._updatePreviewFromPointer(t, this._dragTarget);
    }, this._handlePointerUp = (t) => {
      const e = t.currentTarget;
      e.removeEventListener("pointermove", this._handlePointerMove), e.removeEventListener("pointerup", this._handlePointerUp), e.removeEventListener("pointercancel", this._handlePointerUp), e.hasPointerCapture(t.pointerId) && e.releasePointerCapture(t.pointerId), this._endDrag(!0);
    };
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._endDrag(!1);
  }
  get arcState() {
    const t = Un(this.viewState.operatingState);
    if (!this._dragTarget) return t;
    const e = this.geometry;
    return this._dragTarget === "low" && e.currentAngle !== null && e.lowAngle !== null && e.currentAngle < e.lowAngle ? { ...t, warmActive: !0, warmStrong: !0, subdued: !1 } : this._dragTarget === "high" && e.currentAngle !== null && e.highAngle !== null && e.currentAngle > e.highAngle ? { ...t, coolActive: !0, coolStrong: !0, subdued: !1 } : t;
  }
  get displayClimate() {
    return this._preview ? {
      ...this.viewState.climate,
      targetLow: this._preview.targetLow,
      targetHigh: this._preview.targetHigh
    } : this.viewState.climate;
  }
  get geometry() {
    const t = this.boostOverlay;
    return On(t?.knobClimate ?? this.displayClimate);
  }
  get boostOverlay() {
    return this._dragTarget ? null : Pn(
      this.displayClimate,
      this.viewState.operatingState,
      this.viewState.boost.active
    );
  }
  formatTemp(t) {
    return t === null ? "—" : t.toFixed(1);
  }
  splitTemp(t) {
    if (t === null) return { int: "—", dec: "" };
    const e = t.toFixed(1), [i, n] = e.split(".");
    return { int: i, dec: `.${n}` };
  }
  render() {
    const { climate: t, operatingLabel: e, operatingState: i, dry: n, humidity: o } = this.viewState, r = !!n?.active, s = i === "fan", a = r || s, l = this.displayClimate, c = a ? null : this.boostOverlay, d = this.arcState, u = this.geometry, p = Dn(u, i, this._dragTarget), m = ti(i), x = o?.configured ? kn(o.value) : null, v = 100, b = 100, $ = 78, X = ke(v, b, $, u.startAngle, u.endAngle), R = this.splitTemp(t.current), xt = l.targetLow, rt = l.targetHigh, Ut = c?.kind === "heat" ? c.originalTarget : xt, si = c?.kind === "cool" ? c.originalTarget : rt, ai = u.lowAngle !== null ? J(v, b, $, u.lowAngle) : null, li = u.highAngle !== null ? J(v, b, $, u.highAngle) : null, Bt = u.currentAngle !== null ? J(v, b, $, u.currentAngle) : null, ae = c?.segment == null ? null : c.kind === "heat" ? c.segment.end : c.segment.start, Ft = ae === null ? null : J(v, b, $, ae), ci = m === "heat" ? "heating" : m === "cool" ? "cooling" : m === "dry" ? "drying" : m === "fan" ? "fan" : "";
    return f`
      <div
        class="dial-wrap ${d.subdued ? "subdued" : ""} ${r ? "dry" : ""} ${s ? "fan" : ""}"
      >
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <path class="track" d=${X}></path>
          ${r ? H`<path class="arc-dry" d=${X}></path>` : h}
          ${s ? H`<path class="arc-fan" d=${X}></path>` : h}
          ${a ? h : this._renderArcSegment(v, b, $, p.heatBase, "heat", "base", d)}
          ${a ? h : this._renderArcSegment(
      v,
      b,
      $,
      p.heatRemaining,
      "heat",
      "remaining",
      d
    )}
          ${a ? h : this._renderArcSegment(v, b, $, p.coolBase, "cool", "base", d)}
          ${a ? h : this._renderArcSegment(
      v,
      b,
      $,
      p.coolRemaining,
      "cool",
      "remaining",
      d
    )}
          ${a ? h : this._renderArcSegment(
      v,
      b,
      $,
      c?.segment ?? null,
      c?.kind ?? "heat",
      "boost",
      d
    )}
          ${a ? h : this._renderKnob("low", ai, Ut, "Heating target")}
          ${a ? h : this._renderKnob("high", li, si, "Cooling target")}
          ${!a && Ft ? H`
                  <circle
                    class="boost-cap ${c?.kind === "cool" ? "cool" : "heat"}"
                    cx=${Ft.x}
                    cy=${Ft.y}
                    r="3.5"
                  ></circle>
                ` : h}
          ${Bt ? H`
                  <circle
                    class="current-dot"
                    cx=${Bt.x}
                    cy=${Bt.y}
                    r="5.5"
                  ></circle>
                ` : null}
        </svg>
        <div class="center">
          <div class="state-label ${ci}">${e}</div>
          <div
            class="temperature"
            aria-label="Current temperature ${this.formatTemp(t.current)} degrees"
          >
            <span class="temp-int">${R.int}</span>
            ${R.dec ? f`<span class="temp-dec">${R.dec}</span>` : null}
            <span class="temp-unit">°C</span>
          </div>
          ${x ? f`
                  <div
                    class="humidity"
                    aria-label="Current humidity ${x}"
                  >
                    ${x}
                  </div>
                ` : h}
          ${a ? h : f`
                  <div class="range">
                    <span class="range-heat ${m === "heat" ? "active" : ""}"
                      >${this.formatTemp(xt)}</span
                    >
                    ·
                    <span class="range-cool ${m === "cool" ? "active" : ""}"
                      >${this.formatTemp(rt)}</span
                    >
                  </div>
                `}
        </div>
      </div>
    `;
  }
  _renderArcSegment(t, e, i, n, o, r, s) {
    if (!n) return null;
    const a = ke(t, e, i, n.start, n.end), l = o === "heat", c = l ? s.warmActive : s.coolActive, d = (r === "remaining" || r === "boost") && (l ? s.warmStrong : s.coolStrong);
    return H`<path
      class="arc-${o} ${r} ${c ? "active" : ""} ${d ? "strong" : ""}"
      d=${a}
    ></path>`;
  }
  _renderKnob(t, e, i, n) {
    if (!e || i === null) return h;
    const o = this._dragTarget === t, r = t === "low" ? "knob knob-heat" : "knob knob-cool";
    return H`
      <g
        role="slider"
        aria-label=${n}
        aria-valuemin=${this.viewState.climate.minTemp}
        aria-valuemax=${this.viewState.climate.maxTemp}
        aria-valuenow=${i}
        aria-disabled=${this.disabled ? "true" : "false"}
        tabindex=${this.disabled ? -1 : 0}
        @keydown=${(s) => this._handleKnobKeydown(s, t)}
      >
        <circle
          class="knob-hit ${o ? "dragging" : ""}"
          cx=${e.x}
          cy=${e.y}
          r="18"
          ?disabled=${this.disabled}
          @pointerdown=${(s) => this._handlePointerDown(s, t)}
        ></circle>
        <circle
          class="${r}${o ? " dragging" : ""}"
          cx=${e.x}
          cy=${e.y}
          r="8"
        ></circle>
      </g>
    `;
  }
  _handleKnobKeydown(t, e) {
    if (this.disabled) return;
    const { climate: i } = this.viewState;
    if (i.targetLow === null || i.targetHigh === null) return;
    let n = null;
    if (t.key === "ArrowUp" || t.key === "ArrowRight" ? n = i.step : (t.key === "ArrowDown" || t.key === "ArrowLeft") && (n = -i.step), n === null) return;
    t.preventDefault();
    const o = wn(i, e, n, this.minimumTargetSeparation);
    o && this._commitTarget(o);
  }
  _handlePointerDown(t, e) {
    if (this.disabled) return;
    t.preventDefault(), t.stopPropagation();
    const i = t.currentTarget;
    i.setPointerCapture(t.pointerId), this._dragTarget = e, this._updatePreviewFromPointer(t, e), i.addEventListener("pointermove", this._handlePointerMove), i.addEventListener("pointerup", this._handlePointerUp), i.addEventListener("pointercancel", this._handlePointerUp);
  }
  _updatePreviewFromPointer(t, e) {
    const i = this.shadowRoot?.querySelector("svg");
    if (!i) return;
    const n = Nn(i, t.clientX, t.clientY), o = Tn(
      n,
      e,
      this.viewState.climate,
      this.minimumTargetSeparation
    );
    o && (this._preview = o);
  }
  _endDrag(t) {
    if (t && this._preview) {
      const { targetLow: e, targetHigh: i } = this.viewState.climate;
      (this._preview.targetLow !== e || this._preview.targetHigh !== i) && this._commitTarget(this._preview);
    }
    this._dragTarget = null, this._preview = null;
  }
  _commitTarget(t) {
    this.dispatchEvent(
      new CustomEvent("target-change", {
        bubbles: !0,
        composed: !0,
        detail: t
      })
    );
  }
};
N.styles = [
  Xe,
  q`
      :host {
        display: block;
      }

      .knob-hit {
        fill: transparent;
        stroke: none;
        cursor: grab;
        touch-action: none;
      }

      .knob-hit.dragging {
        cursor: grabbing;
      }
    `
];
ot([
  _({ attribute: !1 })
], N.prototype, "viewState", 2);
ot([
  _({ type: Number })
], N.prototype, "minimumTargetSeparation", 2);
ot([
  _({ type: Boolean })
], N.prototype, "disabled", 2);
ot([
  S()
], N.prototype, "_dragTarget", 2);
ot([
  S()
], N.prototype, "_preview", 2);
N = ot([
  L("climate-dial")
], N);
var Rn = Object.defineProperty, In = Object.getOwnPropertyDescriptor, se = (t, e, i, n) => {
  for (var o = n > 1 ? void 0 : n ? In(e, i) : e, r = t.length - 1, s; r >= 0; r--)
    (s = t[r]) && (o = (n ? s(e, i, o) : s(o)) || o);
  return n && o && Rn(e, i, o), o;
};
let _t = class extends A {
  constructor() {
    super(...arguments), this.active = !1, this.disabled = !1;
  }
  render() {
    return f`
      <button
        class="fan-mode-button ${this.active ? "active" : ""}"
        type="button"
        ?disabled=${this.disabled}
        aria-label=${this.active ? "Leave fan only mode" : "Enable fan only mode"}
        aria-pressed=${this.active ? "true" : "false"}
        title="Fan only"
        @click=${this._handleClick}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 11a1 1 0 0 0-1 1 1 1 0 0 0 1 1 1 1 0 0 0 1-1 1 1 0 0 0-1-1m.5-9C17 2 17.11 5.57 14.75 6.75c-.99.49-1.43 1.54-1.62 2.47.48.2.9.51 1.22.91 3.7-2 7.68-1.21 7.68 2.37 0 4.5-3.57 4.6-4.75 2.23-.5-.99-1.56-1.43-2.49-1.62-.2.48-.51.89-.91 1.23 1.99 3.69 1.2 7.66-2.38 7.66-4.5 0-4.59-3.58-3.23-5.76.98-.49 1.42-1.53 1.62-2.45-.49-.2-.92-.52-1.24-.92C5.96 15.85 2 15.07 2 11.5 2 7 5.56 6.89 6.74 9.26c.5.99 1.55 1.42 2.48 1.61.19-.48.51-.9.92-1.22C8.15 5.96 8.94 2 12.5 2Z"
          ></path>
        </svg>
      </button>
    `;
  }
  _handleClick() {
    this.dispatchEvent(
      new CustomEvent("fan-mode-toggle", { bubbles: !0, composed: !0 })
    );
  }
};
_t.styles = [yt];
se([
  _({ type: Boolean })
], _t.prototype, "active", 2);
se([
  _({ type: Boolean })
], _t.prototype, "disabled", 2);
_t = se([
  L("fan-mode-button")
], _t);
var zn = Object.defineProperty, jn = Object.getOwnPropertyDescriptor, bt = (t, e, i, n) => {
  for (var o = n > 1 ? void 0 : n ? jn(e, i) : e, r = t.length - 1, s; r >= 0; r--)
    (s = t[r]) && (o = (n ? s(e, i, o) : s(o)) || o);
  return n && o && zn(e, i, o), o;
};
let V = class extends A {
  constructor() {
    super(...arguments), this.options = [], this.index = 0, this.readOnly = !1, this.isAuto = !1;
  }
  render() {
    const t = this.options.length > 1 ? this.index / (this.options.length - 1) * 100 : 0;
    return f`
      <div
        class="slider"
        role="slider"
        aria-label="Fan speed"
        aria-valuemin="0"
        aria-valuemax=${Math.max(0, this.options.length - 1)}
        aria-valuenow=${this.index}
        aria-readonly=${this.readOnly ? "true" : "false"}
        tabindex=${this.readOnly ? -1 : 0}
        @keydown=${this._handleKeydown}
      >
        <div class="track-bg"></div>
        <div class="track-fill" style="width: ${t}%"></div>
        <div class="steps">
          ${this.options.map(
      (e, i) => f`
              <button
                class="step ${i === this.index ? "active" : ""} ${this.readOnly ? "readonly" : ""}"
                type="button"
                ?disabled=${this.readOnly}
                aria-label=${e.label}
                title=${e.label}
                aria-current=${i === this.index ? "true" : "false"}
                @click=${() => this._select(i)}
              >
                <span class="dot"></span>
              </button>
            `
    )}
        </div>
      </div>
    `;
  }
  _select(t) {
    this.readOnly || t === this.index || this.dispatchEvent(
      new CustomEvent("fan-select", {
        bubbles: !0,
        composed: !0,
        detail: { index: t, value: this.options[t]?.value }
      })
    );
  }
  _handleKeydown(t) {
    if (this.readOnly) return;
    let e = null;
    t.key === "ArrowRight" || t.key === "ArrowUp" ? e = Math.min(this.options.length - 1, this.index + 1) : t.key === "ArrowLeft" || t.key === "ArrowDown" ? e = Math.max(0, this.index - 1) : t.key === "Home" ? e = 0 : t.key === "End" && (e = this.options.length - 1), e !== null && (t.preventDefault(), this._select(e));
  }
};
V.styles = [Qi];
bt([
  _({ attribute: !1 })
], V.prototype, "options", 2);
bt([
  _({ type: Number })
], V.prototype, "index", 2);
bt([
  _({ type: Boolean })
], V.prototype, "readOnly", 2);
bt([
  _({ type: Boolean })
], V.prototype, "isAuto", 2);
V = bt([
  L("fan-slider")
], V);
var Vn = Object.defineProperty, Kn = Object.getOwnPropertyDescriptor, $t = (t, e, i, n) => {
  for (var o = n > 1 ? void 0 : n ? Kn(e, i) : e, r = t.length - 1, s; r >= 0; r--)
    (s = t[r]) && (o = (n ? s(e, i, o) : s(o)) || o);
  return n && o && Vn(e, i, o), o;
};
let K = class extends A {
  constructor() {
    super(...arguments), this.on = !1, this.dry = !1, this.fan = !1, this.disabled = !1;
  }
  render() {
    return f`
      <button
        class="power-button ${this.on ? "on" : ""} ${this.dry ? "dry" : ""} ${this.fan ? "fan" : ""}"
        type="button"
        ?disabled=${this.disabled}
        aria-label=${this.on ? "Turn climate off" : "Turn climate on"}
        aria-pressed=${this.on ? "true" : "false"}
        @click=${this._handleClick}
      >
        ${this.on ? "⏻" : "○"}
      </button>
    `;
  }
  _handleClick() {
    this.dispatchEvent(
      new CustomEvent("power-toggle", { bubbles: !0, composed: !0 })
    );
  }
};
K.styles = [yt];
$t([
  _({ type: Boolean })
], K.prototype, "on", 2);
$t([
  _({ type: Boolean })
], K.prototype, "dry", 2);
$t([
  _({ type: Boolean })
], K.prototype, "fan", 2);
$t([
  _({ type: Boolean })
], K.prototype, "disabled", 2);
K = $t([
  L("power-button")
], K);
var Wn = Object.defineProperty, qn = Object.getOwnPropertyDescriptor, G = (t, e, i, n) => {
  for (var o = n > 1 ? void 0 : n ? qn(e, i) : e, r = t.length - 1, s; r >= 0; r--)
    (s = t[r]) && (o = (n ? s(e, i, o) : s(o)) || o);
  return n && o && Wn(e, i, o), o;
};
function Mt(t, e, i, n) {
  const o = n * Math.PI / 180;
  return { x: t + i * Math.cos(o), y: e + i * Math.sin(o) };
}
function Me(t, e, i, n, o) {
  const r = Mt(t, e, i, n), s = Mt(t, e, i, o), a = o - n > 180 ? 1 : 0;
  return `M ${r.x} ${r.y} A ${i} ${i} 0 ${a} 1 ${s.x} ${s.y}`;
}
function Gn(t, e, i) {
  const n = t.getBoundingClientRect(), o = (e - n.left) / n.width * 200, r = (i - n.top) / n.height * 200, s = Math.atan2(r - 100, o - 100) * 180 / Math.PI;
  return re(s);
}
let D = class extends A {
  constructor() {
    super(...arguments), this.minutes = 0, this.phase = "setting", this.operatingState = "unknown", this.showRemove = !1, this.disabled = !1, this._dragging = !1;
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._endDrag(!1);
  }
  get accentClass() {
    const t = ti(this.operatingState);
    return t === "heat" || t === "cool" || t === "fan" || t === "dry" ? t : "neutral";
  }
  get canConfirm() {
    return it(this.minutes) >= 5;
  }
  get showConfirmActions() {
    return this.phase === "confirm" && !this._dragging;
  }
  render() {
    const n = Me(100, 100, 78, w, B), o = ln(this.minutes), r = this.minutes > 0 ? Me(100, 100, 78, w, o) : null, s = Mt(100, 100, 78, o), a = this.accentClass;
    return f`
      <div class="dial-wrap ${a === "fan" ? "fan" : ""}">
        <svg
          viewBox="0 0 200 200"
          aria-hidden=${this.phase === "confirm" ? "true" : "false"}
          role=${this.phase === "setting" ? "slider" : "none"}
          aria-valuemin="0"
          aria-valuemax=${pt}
          aria-valuenow=${this.minutes}
          aria-label="Shutoff timer duration"
          @pointerdown=${this._onPointerDown}
        >
          <path class="track" d=${n}></path>
          ${r ? H`<path class="arc-selected ${a}" d=${r}></path>` : h}
          ${this._hourLabels(100, 100, 92)}
          <circle
            class="knob-hit dragging"
            cx=${s.x}
            cy=${s.y}
            r="14"
          ></circle>
          <circle
            class="knob ${a}"
            cx=${s.x}
            cy=${s.y}
            r="7"
          ></circle>
        </svg>
        <div class="center">
          <div class="state-label ${a}">Set timer</div>
          <div
            class="temperature"
            aria-label="Duration ${Ae(this.minutes)}"
          >
            <span class="temp-int">${Ae(this.minutes)}</span>
          </div>
          <div class="humidity">hours : minutes</div>
          ${this.showConfirmActions ? f`
                  <div class="timer-actions">
                    <button
                      class="confirm"
                      type="button"
                      ?disabled=${this.disabled || !this.canConfirm}
                      @click=${this._confirm}
                    >
                      Confirm timer
                    </button>
                    <button
                      class="cancel"
                      type="button"
                      ?disabled=${this.disabled}
                      @click=${this._cancelSetup}
                    >
                      Cancel
                    </button>
                    ${this.showRemove ? f`
                            <button
                              class="remove"
                              type="button"
                              ?disabled=${this.disabled}
                              @click=${this._removeTimer}
                            >
                              Remove timer
                            </button>
                          ` : h}
                  </div>
                ` : f`<div class="hint">Drag to set timer</div>`}
        </div>
      </div>
    `;
  }
  _hourLabels(t, e, i) {
    const n = [];
    for (let o = 0; o <= 8; o += 1) {
      const r = w + o / 8 * vt, s = Mt(t, e, i, r);
      n.push(H`<text class="hour-label" x=${s.x} y=${s.y}>${o}h</text>`);
    }
    return n;
  }
  _onPointerDown(t) {
    if (this.disabled) return;
    const i = t.composedPath().find((r) => r instanceof SVGSVGElement);
    if (!i) return;
    t.preventDefault(), this._dragging = !0, typeof i.setPointerCapture == "function" && i.setPointerCapture(t.pointerId), this._setMinutesFromPointer(i, t.clientX, t.clientY);
    const n = (r) => this._onPointerMove(r, i), o = (r) => this._onPointerUp(r, i, n, o);
    i.addEventListener("pointermove", n), i.addEventListener("pointerup", o), i.addEventListener("pointercancel", o);
  }
  _onPointerMove(t, e) {
    this._dragging && this._setMinutesFromPointer(e, t.clientX, t.clientY);
  }
  _onPointerUp(t, e, i, n) {
    this._dragging && (this._dragging = !1, typeof e.releasePointerCapture == "function" && e.releasePointerCapture(t.pointerId), e.removeEventListener("pointermove", i), e.removeEventListener("pointerup", n), e.removeEventListener("pointercancel", n), this.dispatchEvent(
      new CustomEvent("shutoff-duration-release", { bubbles: !0, composed: !0 })
    ));
  }
  _endDrag(t) {
    this._dragging = !1;
  }
  _setMinutesFromPointer(t, e, i) {
    const n = Gn(t, e, i), o = cn(n);
    this._emitMinutes(o);
  }
  _emitMinutes(t) {
    this.dispatchEvent(
      new CustomEvent("shutoff-duration-change", {
        bubbles: !0,
        composed: !0,
        detail: { minutes: it(t) }
      })
    );
  }
  _confirm() {
    this.dispatchEvent(
      new CustomEvent("shutoff-confirm", { bubbles: !0, composed: !0 })
    );
  }
  _cancelSetup() {
    this.dispatchEvent(
      new CustomEvent("shutoff-cancel-setup", { bubbles: !0, composed: !0 })
    );
  }
  _removeTimer() {
    this.dispatchEvent(
      new CustomEvent("shutoff-remove", { bubbles: !0, composed: !0 })
    );
  }
};
D.styles = [
  Xe,
  q`
      .arc-selected {
        fill: none;
        stroke-width: 7;
        stroke-linecap: round;
      }

      .arc-selected.heat {
        stroke: var(--tst-heat-color, #e53935);
      }
      .arc-selected.cool {
        stroke: var(--tst-cool-color, #1e88e5);
      }
      .arc-selected.fan {
        stroke: var(--tst-fan-color, #26a69a);
      }
      .arc-selected.dry {
        stroke: var(--tst-dry-color, #fdd835);
      }
      .arc-selected.neutral {
        stroke: var(--primary-color, #03a9f4);
      }

      .hour-label {
        fill: var(--secondary-text-color, #9e9e9e);
        font-size: 8px;
        text-anchor: middle;
        dominant-baseline: middle;
        user-select: none;
      }

      .hint {
        margin-top: 0.35rem;
        color: var(--secondary-text-color, #9e9e9e);
        font-size: 0.78rem;
      }

      .center {
        pointer-events: none;
      }

      .timer-actions {
        pointer-events: auto;
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
        align-items: center;
        width: 100%;
        margin-top: 0.35rem;
      }

      .timer-actions button {
        font: inherit;
        cursor: pointer;
        border-radius: 999px;
        border: 1px solid transparent;
        padding: 0.45rem 0.85rem;
        background: transparent;
        color: var(--primary-text-color, #fff);
      }

      .timer-actions .confirm {
        background: var(--primary-color, #03a9f4);
        color: var(--text-primary-color, #fff);
        border-color: transparent;
        min-width: 8.5rem;
      }

      .timer-actions .confirm:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }

      .timer-actions .cancel {
        color: var(--secondary-text-color, #9e9e9e);
      }

      .timer-actions .remove {
        color: var(--error-color, #f44336);
        font-size: 0.82rem;
      }
    `
];
G([
  _({ type: Number })
], D.prototype, "minutes", 2);
G([
  _({ attribute: !1 })
], D.prototype, "phase", 2);
G([
  _({ attribute: !1 })
], D.prototype, "operatingState", 2);
G([
  _({ type: Boolean })
], D.prototype, "showRemove", 2);
G([
  _({ type: Boolean })
], D.prototype, "disabled", 2);
G([
  S()
], D.prototype, "_dragging", 2);
D = G([
  L("shutoff-timer-dial")
], D);
var Xn = Object.defineProperty, Yn = Object.getOwnPropertyDescriptor, wt = (t, e, i, n) => {
  for (var o = n > 1 ? void 0 : n ? Yn(e, i) : e, r = t.length - 1, s; r >= 0; r--)
    (s = t[r]) && (o = (n ? s(e, i, o) : s(o)) || o);
  return n && o && Xn(e, i, o), o;
};
let W = class extends A {
  constructor() {
    super(...arguments), this.active = !1, this.disabled = !1, this.title = "Shutoff timer", this.countdown = null;
  }
  render() {
    const t = this.active && this.countdown, e = t ? `Shutoff in ${this.countdown}. Edit timer` : this.active ? "Edit shutoff timer" : "Set shutoff timer";
    return f`
      <button
        class="timer-button ${this.active ? "active" : ""} ${t ? "armed" : ""}"
        type="button"
        ?disabled=${this.disabled}
        aria-label=${e}
        aria-pressed=${this.active ? "true" : "false"}
        title=${this.title}
        @click=${this._handleClick}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 20a8 8 0 1 0-8-8 8 8 0 0 0 8 8m0 2a10 10 0 1 1 10-10 10 10 0 0 1-10 10m-.25-10h1.5v4.25l3.5 2.08-.75 1.23L11.25 16V12Z"
          />
        </svg>
        ${t ? f`
                <span class="timer-countdown" aria-hidden="true"
                  >${this.countdown}</span
                >
              ` : h}
      </button>
    `;
  }
  _handleClick() {
    this.dispatchEvent(
      new CustomEvent("timer-press", { bubbles: !0, composed: !0 })
    );
  }
};
W.styles = [yt];
wt([
  _({ type: Boolean })
], W.prototype, "active", 2);
wt([
  _({ type: Boolean })
], W.prototype, "disabled", 2);
wt([
  _({ type: String })
], W.prototype, "title", 2);
wt([
  _({ type: String })
], W.prototype, "countdown", 2);
W = wt([
  L("timer-button")
], W);
function Zn(t, e) {
  const i = `${t}.${e}`;
  if (Fi.includes(i))
    throw new Error(`Forbidden service call: ${i}`);
  if (!Bi.includes(t))
    throw new Error(`Service domain not allowed: ${t}`);
}
function ni(t) {
  return {
    domain: "climate",
    service: "set_hvac_mode",
    data: {
      entity_id: t.climate_entity,
      hvac_mode: Ln(t)
    }
  };
}
function Jn(t) {
  return {
    domain: "climate",
    service: "set_hvac_mode",
    data: {
      entity_id: t.climate_entity,
      hvac_mode: ee
    }
  };
}
function Qn(t) {
  return {
    domain: "climate",
    service: "set_hvac_mode",
    data: {
      entity_id: t.climate_entity,
      hvac_mode: "off"
    }
  };
}
function to(t, e) {
  return {
    domain: "climate",
    service: "set_temperature",
    data: {
      entity_id: t.climate_entity,
      target_temp_low: e.targetLow,
      target_temp_high: e.targetHigh,
      hvac_mode: "heat_cool"
    }
  };
}
function eo(t) {
  return {
    domain: "input_boolean",
    service: "turn_on",
    data: {
      entity_id: t.fan_auto_entity
    }
  };
}
function io(t) {
  return {
    domain: "input_boolean",
    service: "turn_off",
    data: {
      entity_id: t.fan_auto_entity
    }
  };
}
function oi(t, e) {
  return {
    domain: "input_select",
    service: "select_option",
    data: {
      entity_id: t.fan_override_entity,
      option: e
    }
  };
}
function no(t) {
  return {
    domain: "script",
    service: "turn_on",
    data: {
      entity_id: t.boost_script_entity
    }
  };
}
function oo(t) {
  return {
    domain: "script",
    service: "turn_on",
    data: {
      entity_id: t.boost_cancel_script_entity
    }
  };
}
function ro(t) {
  const e = t.indexOf(".");
  return e === -1 ? t : t.slice(0, e);
}
function so(t) {
  return t.dry_entity ? {
    domain: ro(t.dry_entity),
    service: "turn_off",
    data: {
      entity_id: t.dry_entity
    }
  } : null;
}
async function E(t, e) {
  Zn(e.domain, e.service), await t.callService(e.domain, e.service, e.data);
}
async function Te(t, e, i) {
  await E(
    t,
    i ? Jn(e) : ni(e)
  );
}
async function ao(t, e, i) {
  if (!i) {
    await ri(t, e), await E(t, Qn(e));
    return;
  }
  await E(t, ni(e));
}
async function lo(t, e, i) {
  await E(t, to(e, i));
}
async function Oe(t, e, i) {
  if (e.fan_auto_entity) {
    await E(
      t,
      i ? eo(e) : io(e)
    );
    return;
  }
  e.fan_override_entity && await E(t, oi(e, i ? "auto" : "low"));
}
async function Pe(t, e, i) {
  await E(t, oi(e, i));
}
async function co(t, e) {
  await E(t, no(e));
}
async function jt(t, e) {
  e.boost_cancel_script_entity && await E(t, oo(e));
}
async function ri(t, e) {
  const i = so(e);
  i && await E(t, i);
}
function uo(t, e) {
  return {
    domain: "script",
    service: "turn_on",
    data: {
      entity_id: t.shutoff_confirm_script_entity,
      duration_minutes: e,
      variables: {
        duration_minutes: e
      }
    }
  };
}
function ho(t) {
  return {
    domain: "script",
    service: "turn_on",
    data: {
      entity_id: t.shutoff_cancel_script_entity
    }
  };
}
async function fo(t, e, i) {
  e.shutoff_confirm_script_entity && await E(t, uo(e, i));
}
async function po(t, e) {
  e.shutoff_cancel_script_entity && await E(t, ho(e));
}
var _o = Object.defineProperty, mo = Object.getOwnPropertyDescriptor, M = (t, e, i, n) => {
  for (var o = n > 1 ? void 0 : n ? mo(e, i) : e, r = t.length - 1, s; r >= 0; r--)
    (s = t[r]) && (o = (n ? s(e, i, o) : s(o)) || o);
  return n && o && _o(e, i, o), o;
};
let C = class extends A {
  constructor() {
    super(...arguments), this._pending = !1, this._shutoffUi = "normal", this._shutoffDraftMinutes = 0, this._shutoffEditHadActive = !1, this._shutoffEditExpiresMs = void 0, this._countdownTick = 0, this._shutoffOptimisticExpiresMs = null;
  }
  setConfig(t) {
    const e = Ye(t);
    if (!!(t.entity?.trim() || t.climate_entity?.trim()) && e.length)
      throw new Error(e.join("; "));
    this._config = t;
  }
  static getConfigElement() {
    return document.createElement(`${Qt}-editor`);
  }
  static getStubConfig() {
    return {};
  }
  /**
   * Approximate row count for legacy Masonry layouts.
   * Sections dashboards use {@link getGridOptions} instead.
   */
  getCardSize() {
    return 8;
  }
  getGridOptions() {
    return {
      columns: 6,
      min_columns: 6,
      rows: 8,
      min_rows: 7
    };
  }
  _resolvedConfig() {
    return Dt(this.hass, this._config);
  }
  connectedCallback() {
    super.connectedCallback(), this._startCountdownTimer();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._stopCountdownTimer();
  }
  updated(t) {
    super.updated(t), t.has("hass") && (this._syncShutoffExpiryWhileEditing(), this._startCountdownTimer());
  }
  _startCountdownTimer() {
    this._countdownTimer === void 0 && (this._countdownTimer = window.setInterval(() => {
      this._countdownTick += 1, this._syncShutoffExpiryWhileEditing();
    }, 1e3));
  }
  _stopCountdownTimer() {
    this._countdownTimer !== void 0 && (window.clearInterval(this._countdownTimer), this._countdownTimer = void 0);
  }
  _syncShutoffExpiryWhileEditing() {
    if (!this.hass || this._shutoffUi === "normal") return;
    const t = T(this.hass, this._config);
    if (!It({
      climateOn: t.climate.isOn,
      dryActive: t.dry.active,
      operatingState: t.operatingState
    })) {
      this._resetShutoffUi();
      return;
    }
    if (this._shutoffEditHadActive && !t.shutoff.active) {
      this._resetShutoffUi();
      return;
    }
    if (!this._shutoffEditHadActive && t.shutoff.active) {
      this._resetShutoffUi();
      return;
    }
    if (this._shutoffEditExpiresMs !== void 0 && t.shutoff.expiresAtMs !== this._shutoffEditExpiresMs) {
      if (!t.shutoff.active) {
        this._resetShutoffUi();
        return;
      }
      if (this._shutoffEditExpiresMs = t.shutoff.expiresAtMs, this._shutoffEditHadActive = !0, t.shutoff.expiresAtMs !== null) {
        const i = O(t.shutoff.expiresAtMs);
        this._shutoffDraftMinutes = Se(i);
      }
    }
  }
  _resetShutoffUi() {
    this._shutoffUi = "normal", this._shutoffDraftMinutes = 0, this._shutoffEditHadActive = !1, this._shutoffEditExpiresMs = void 0;
  }
  _effectiveShutoffExpiresMs(t) {
    this._countdownTick;
    const e = t.shutoff.expiresAtMs, i = this._shutoffOptimisticExpiresMs;
    return e !== null && O(e) > 0 ? (i !== null && (this._shutoffOptimisticExpiresMs = null), e) : i !== null && O(i) > 0 ? i : (i !== null && (this._shutoffOptimisticExpiresMs = null), e);
  }
  _shutoffVisuallyActive(t) {
    if (!t.shutoff.backendReady) return !1;
    const e = this._effectiveShutoffExpiresMs(t);
    return e !== null && O(e) > 0;
  }
  _liveShutoffCountdownHm(t) {
    const e = this._effectiveShutoffExpiresMs(t);
    return !this._shutoffVisuallyActive(t) || e === null ? null : hn(e);
  }
  render() {
    if (!this._config) return f``;
    const t = T(this.hass, this._config), e = this._resolvedConfig(), i = Ht(e), n = this._pending || t.errors.length > 0, o = this._shutoffUi !== "normal", r = this._liveShutoffCountdownHm(t), s = It({
      climateOn: t.climate.isOn,
      dryActive: t.dry.active,
      operatingState: t.operatingState
    }), a = t.shutoff.available && s && !o, l = n || !t.shutoff.backendReady, c = a ? f`
          <timer-button
            .active=${this._shutoffVisuallyActive(t)}
            .countdown=${r}
            .disabled=${l}
            .title=${t.shutoff.backendReady ? r ? `Shuts off in ${r}` : "Shutoff timer" : "Timer not enabled on this Home Assistant instance yet"}
            @timer-press=${this._openShutoffEditor}
          ></timer-button>
        ` : h, d = this._shutoffUi === "confirm" ? "confirm" : "setting";
    return t.errors.length ? f`
        <ha-card>
          <div class="card">
            <div class="error">${t.errors.join(" ")}</div>
          </div>
        </ha-card>
      ` : f`
      <ha-card>
        <div class="card">
          <div class="title">${t.title}</div>
          ${r && !o ? f`
                  <div class="shutoff-active-strip" aria-live="polite">
                    ${r} until shutoff
                  </div>
                ` : h}

          <div class="dial-section">
            ${o ? f`
                    <shutoff-timer-dial
                      .minutes=${this._shutoffDraftMinutes}
                      .phase=${d}
                      .operatingState=${t.operatingState}
                      .showRemove=${this._shutoffEditHadActive}
                      .disabled=${n}
                      @shutoff-duration-change=${this._handleShutoffDraftChange}
                      @shutoff-duration-release=${this._handleShutoffDraftRelease}
                      @shutoff-confirm=${this._handleShutoffConfirm}
                      @shutoff-cancel-setup=${this._handleShutoffCancelSetup}
                      @shutoff-remove=${this._handleShutoffRemove}
                    ></shutoff-timer-dial>
                  ` : f`
                    <climate-dial
                      .viewState=${t}
                      .disabled=${n}
                      .minimumTargetSeparation=${Hn(e)}
                      @target-change=${this._handleTargetChange}
                    ></climate-dial>
                  `}
            ${o ? h : f`
                    <div
                      class="dial-controls ${t.operatingState === "fan" ? "fan" : ""}"
                    >
                      <power-button
                        .on=${t.climate.isOn || t.dry.active}
                        .dry=${t.dry.active}
                        .fan=${t.operatingState === "fan"}
                        .disabled=${n}
                        @power-toggle=${this._togglePower}
                      ></power-button>
                      ${t.dry.active ? h : f`
                              <fan-mode-button
                                .active=${t.operatingState === "fan"}
                                .disabled=${n}
                                @fan-mode-toggle=${this._toggleFanOnly}
                              ></fan-mode-button>
                            `}
                      ${t.dry.active ? f`
                              ${c}
                              <boost-button
                                .switchMode=${!0}
                                .active=${!1}
                                .disabled=${n}
                                .remaining=${null}
                                .hasCancel=${!1}
                                @switch-mode=${this._handleSwitchMode}
                              ></boost-button>
                            ` : f`
                              ${c}
                              ${t.operatingState === "fan" ? h : t.boost.available ? f`
                                        <boost-button
                                          .switchMode=${!1}
                                          .active=${t.boost.active}
                                          .disabled=${n}
                                          .remaining=${t.boost.remaining}
                                          .hasCancel=${t.boost.hasCancel}
                                          @boost-press=${this._handleBoost}
                                          @boost-cancel=${this._handleBoostCancel}
                                        ></boost-button>
                                      ` : h}
                            `}
                    </div>
                  `}
          </div>

          ${t.fan.available && !t.dry.active && !o ? f`
                  <div class="fan-section">
                    <div class="fan-row">
                      <button
                        class="auto-toggle ${t.fan.isAuto ? "active" : ""}"
                        type="button"
                        aria-label="${t.fan.isAuto ? "Disable automatic fan" : "Enable automatic fan"}"
                        aria-pressed=${t.fan.isAuto ? "true" : "false"}
                        ?disabled=${n || t.boost.active}
                        @click=${this._toggleFanAuto}
                      >
                        Auto
                      </button>
                      <fan-slider
                        .options=${i}
                        .index=${t.fan.sliderIndex}
                        .readOnly=${t.fan.readOnly}
                        .isAuto=${t.fan.isAuto}
                        @fan-select=${this._handleFanSelect}
                      ></fan-slider>
                      ${e.show_recommended_fan !== !1 && t.fan.recommendedValue ? f`
                              <span
                                class="fan-rec"
                                title="Recommended fan speed: ${t.fan.recommendedValue}"
                              >
                                Rec: ${t.fan.recommendedValue}
                              </span>
                            ` : h}
                    </div>
                  </div>
                ` : h}
          ${t.warnings.length ? f`<div class="warning">${t.warnings.join(" ")}</div>` : h}
          <div class="card-version" title="Card version">v${ze}</div>
        </div>
      </ha-card>
    `;
  }
  async _withPending(t) {
    if (!(this._pending || !this.hass)) {
      this._pending = !0;
      try {
        return await t();
      } finally {
        this._pending = !1;
      }
    }
  }
  async _togglePower() {
    if (!this.hass) return;
    const t = this._resolvedConfig(), e = T(this.hass, this._config), i = e.climate.isOn || e.dry.active;
    await this._withPending(() => ao(this.hass, t, !i));
  }
  async _handleTargetChange(t) {
    if (!this.hass || !t.detail) return;
    const e = this._resolvedConfig(), i = T(this.hass, this._config);
    i.dry.active || i.operatingState === "fan" || await this._withPending(async () => {
      i.boost.active && await jt(this.hass, e), await lo(this.hass, e, t.detail);
    });
  }
  async _handleBoost() {
    this.hass && await this._withPending(() => co(this.hass, this._resolvedConfig()));
  }
  async _toggleFanOnly() {
    if (!this.hass) return;
    const t = this._resolvedConfig(), e = T(this.hass, this._config);
    if (e.dry.active) return;
    const i = e.operatingState !== "fan";
    await this._withPending(async () => {
      if (i ? (await Te(this.hass, t, !0), e.boost.active && await jt(this.hass, t)) : await Te(this.hass, t, !1), i && t.fan_override_entity) {
        const n = e.fan.isAuto ? Ve : e.fan.manualValue;
        n && await Pe(this.hass, t, n);
      }
    });
  }
  async _handleSwitchMode() {
    this.hass && await this._withPending(() => ri(this.hass, this._resolvedConfig()));
  }
  async _handleBoostCancel() {
    this.hass && await this._withPending(() => jt(this.hass, this._resolvedConfig()));
  }
  async _toggleFanAuto() {
    if (!this.hass) return;
    const t = this._resolvedConfig(), e = T(this.hass, this._config);
    e.boost.active || await this._withPending(() => Oe(this.hass, t, !e.fan.isAuto));
  }
  _openShutoffEditor() {
    if (!this.hass) return;
    const t = T(this.hass, this._config);
    if (!(!t.shutoff.available || !t.shutoff.backendReady)) {
      if (this._shutoffEditHadActive = t.shutoff.active, this._shutoffEditExpiresMs = t.shutoff.expiresAtMs, t.shutoff.active && t.shutoff.expiresAtMs !== null) {
        const e = O(t.shutoff.expiresAtMs);
        this._shutoffDraftMinutes = Se(e);
      } else
        this._shutoffDraftMinutes = 0;
      this._shutoffUi = "setting";
    }
  }
  _handleShutoffDraftChange(t) {
    this._shutoffDraftMinutes = t.detail.minutes;
  }
  _handleShutoffDraftRelease() {
    this._shutoffUi = "confirm";
  }
  async _handleShutoffConfirm() {
    if (!this.hass) return;
    const t = T(this.hass, this._config);
    if (!It({
      climateOn: t.climate.isOn,
      dryActive: t.dry.active,
      operatingState: t.operatingState
    })) {
      this._resetShutoffUi();
      return;
    }
    if (this._shutoffEditHadActive && !t.shutoff.active) {
      this._resetShutoffUi();
      return;
    }
    const e = this._resolvedConfig(), i = this._shutoffDraftMinutes;
    await this._withPending(async () => {
      await fo(this.hass, e, i), i >= 5 && (this._shutoffOptimisticExpiresMs = Date.now() + an(i)), this._resetShutoffUi();
    });
  }
  _handleShutoffCancelSetup() {
    this._resetShutoffUi();
  }
  async _handleShutoffRemove() {
    if (!this.hass) return;
    const t = this._resolvedConfig();
    await this._withPending(async () => {
      await po(this.hass, t), this._shutoffOptimisticExpiresMs = null, this._resetShutoffUi();
    });
  }
  async _handleFanSelect(t) {
    if (!this.hass || !t.detail?.value) return;
    const e = T(this.hass, this._config);
    if (e.boost.active) return;
    const i = this._resolvedConfig();
    await this._withPending(async () => {
      e.fan.isAuto && i.fan_auto_entity && await Oe(this.hass, i, !1), await Pe(this.hass, i, t.detail.value);
    });
  }
};
C.styles = [yt];
M([
  _({ attribute: !1 })
], C.prototype, "hass", 2);
M([
  S()
], C.prototype, "_config", 2);
M([
  S()
], C.prototype, "_pending", 2);
M([
  S()
], C.prototype, "_shutoffUi", 2);
M([
  S()
], C.prototype, "_shutoffDraftMinutes", 2);
M([
  S()
], C.prototype, "_shutoffEditHadActive", 2);
M([
  S()
], C.prototype, "_shutoffEditExpiresMs", 2);
M([
  S()
], C.prototype, "_countdownTick", 2);
M([
  S()
], C.prototype, "_shutoffOptimisticExpiresMs", 2);
C = M([
  L(Qt)
], C);
window.customCards = window.customCards ?? [];
const De = window.customCards.findIndex((t) => t.type === Vt), Le = {
  type: Vt,
  name: Ie,
  description: "A dual-range climate card with staged Boost and Maintain feedback.",
  preview: !0,
  documentationURL: Di,
  getEntitySuggestion(t, e) {
    return qi(t, e) ? {
      config: {
        type: `custom:${Vt}`,
        entity: e
      }
    } : null;
  }
};
De >= 0 ? window.customCards[De] = Le : window.customCards.push(Le);
console.info(
  `%c ${Ie} %c v${ze} `,
  "color: white; background: #03a9f4; font-weight: 700;",
  "color: #03a9f4; background: white; font-weight: 700;"
);
export {
  C as TwoStageThermostatCard
};
//# sourceMappingURL=two-state-thermostat.js.map
