<template>
  <div ref="root" class="pn">
    <header class="top">
      <div class="brand"><span class="loaf" aria-hidden="true"></span><span>pumpernickel studio</span></div>
      <div class="top-actions">
        <router-link to="/pumpernickel">back</router-link>
        <button id="newBtn" type="button">new</button>
        <button id="exampleBtn" type="button">example</button>
        <button id="openBtn" type="button">open .eire</button>
        <button id="previewBtn" type="button">preview</button>
        <button id="saveBtn" class="primary" type="button">save .eire</button>
        <input id="openFile" type="file" accept=".eire,.zip,application/vnd.eire" hidden>
        <input id="assetFile" type="file" accept="image/*,audio/*,video/*" hidden>
      </div>
    </header>

    <div class="app">
      <aside class="left">
        <div class="panel-title">document</div>
        <input id="docTitle" class="docname" value="untitled document" aria-label="document title">
        <div class="panel-title">layout</div>
        <select id="layout" class="layout-select">
          <option value="flow">flow document</option>
          <option value="canvas">free canvas</option>
          <option value="slides">slides</option>
        </select>
        <div class="panel-title">add something</div>
        <div class="toolgrid">
          <button class="tool" type="button" data-add="heading"><span>H</span>heading</button>
          <button class="tool" type="button" data-add="paragraph"><span>¶</span>text</button>
          <button class="tool" type="button" data-add="image"><span>▧</span>image</button>
          <button class="tool" type="button" data-add="video"><span>▶</span>video</button>
          <button class="tool" type="button" data-add="audio"><span>♫</span>audio</button>
          <button class="tool" type="button" data-add="quote"><span>“</span>quote</button>
          <button class="tool" type="button" data-add="divider"><span>―</span>divider</button>
          <button class="tool" type="button" data-add="button"><span>▣</span>button</button>
          <button class="tool" type="button" data-add="table"><span>▦</span>table</button>
          <button class="tool" type="button" data-add="code"><span>{ }</span>code</button>
          <button class="tool" type="button" data-add="callout"><span>▤</span>callout</button>
        </div>
        <div class="stack"></div>
        <div class="panel-title">pages</div>
        <div id="pages"></div>
        <button id="addPage" class="smallbtn" type="button">+ add page</button>
        <div class="stack"></div>
        <div class="panel-title">bread status</div>
        <div class="note">freshly baked document.<br>no actual bread included.</div>
      </aside>

      <div class="center">
        <div class="canvas-wrap">
          <div class="canvas-head">
            <span id="pageLabel">page 1 · flow document</span>
            <span>
              <span id="zoomLabel" class="mode-pill">100%</span>
              <button id="zoomOut" type="button" aria-label="zoom out">−</button>
              <button id="zoomIn" type="button" aria-label="zoom in">+</button>
            </span>
          </div>
          <section id="paper" class="paper" aria-label="document canvas"></section>
        </div>
      </div>

      <aside class="right">
        <div class="panel-title">properties</div>
        <div id="inspector" class="inspector-empty">select an element to edit its properties. click a block on the page.</div>
        <div>
          <div class="panel-title">document theme</div>
          <div class="field">
            <label for="bgColor">page background</label>
            <input id="bgColor" type="color" value="#f8f8f6">
          </div>
          <div class="field">
            <label for="textColor">text colour</label>
            <input id="textColor" type="color" value="#111111">
          </div>
          <button id="resetTheme" class="smallbtn" type="button">reset theme</button>
        </div>
        <div>
          <div class="panel-title">document info</div>
          <div id="docInfo" class="doc-note">EIRE 1.0</div>
          <div class="field">
            <button id="deleteElement" class="smallbtn danger" type="button">delete selected element</button>
          </div>
        </div>
      </aside>
    </div>
    <div id="status" class="status" role="status"></div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { EXAMPLE_EIRE_URL } from "../pumpernickel/package.js";
import { mountStudio } from "../pumpernickel/studio.js";
import "../pumpernickel/studio.css";

const route = useRoute();
const root = ref(null);
let stop = () => {};

onMounted(() => {
  stop = mountStudio(root.value, {
    exampleUrl: EXAMPLE_EIRE_URL,
    openExample: route.query.example === "1",
  });
});

onBeforeUnmount(() => stop());
</script>
