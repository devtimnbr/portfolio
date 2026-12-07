---
layout: ../../layouts/BlogPostLayout.astro
title: "Adding a Copy Code Button in Astro Markdown Code Blocks"
description: "Add a small copy button to code examples rendered from Markdown in Astro, with feedback when a snippet reaches the clipboard."
author: "Tim Neubauer"
date: "14 Jan 2023"
block: 771911
img: "/blog/copy-code.webp"
draft: false
---

Code examples are useful until you need to copy one. On a short snippet, selecting the text is easy; on a long one, it is surprisingly easy to miss the first line or grab the line numbers too. A copy button removes that little bit of friction.

The approach here is deliberately small: Astro renders the Markdown as HTML, and a browser script finds each `<pre>` element and adds a button. The same script works on any page that uses ordinary HTML code blocks.

## Preparing the Astro Layout

Put the script in the layout that renders your blog posts. The `<slot />` is where Astro inserts the page content, including the code blocks generated from Markdown:

```html
---
---

<script></script>
<slot />
```

Astro lets a Markdown file choose its layout through frontmatter. For example, a post can point to the layout like this:

````markdown
---
layout: ./layouts/BlogPostLayout.astro
---

# Post Title

```javascript
let hello = "world";
```
````

## Adding the Copy Button

Start with the button's default label, then collect the code blocks rendered on the page:

```javascript
let copyButtonLabel = "Copy Code";
let codeBlocks = Array.from(document.querySelectorAll("pre"));
```

Each `<pre>` gets a relatively positioned wrapper. That gives the button a stable corner to sit in without changing the layout of the code itself:

```javascript
for (let codeBlock of codeBlocks) {
  let wrapper = document.createElement("div");
  wrapper.style.position = "relative";
}
```

Create the button and position it over the top-right corner of the code block:

```javascript
let copyButton = document.createElement("button");
copyButton.className = "copy-code";
copyButton.innerHTML = copyButtonLabel;
```

```css
.copy-code {
  position: absolute;
  top: 0;
  right: 0;
  background-color: #3730a3;
  padding: 0.25rem 0.5rem;
  font-size: 0.75rem;
  line-height: 1rem;
}

.copy-code:hover {
  background-color: #312e81;
}
```

Now attach the button to the code block and place the wrapper around it. Setting a `tabindex` makes the code block itself focusable from the keyboard:

```javascript
codeBlock.setAttribute("tabindex", "0");
codeBlock.appendChild(copyButton);

codeBlock.parentNode.insertBefore(wrapper, codeBlock);
wrapper.appendChild(codeBlock);
```

The button's click handler can pass both elements to a helper. The helper reads the rendered text from the nested `<code>` element and writes it to the clipboard:

```javascript
copyButton.addEventListener("click", async () => {
  await copyCode(codeBlock, copyButton);
});

async function copyCode(block, button) {
  let code = block.querySelector("code");
  let text = code.innerText;

  await navigator.clipboard.writeText(text);
}
```

Give the reader a quick confirmation by changing the label briefly after the copy succeeds:

```javascript
async function copyCode(block, button) {
  let code = block.querySelector("code");
  let text = code.innerText;

  await navigator.clipboard.writeText(text);

  button.innerText = "Code Copied";

  setTimeout(() => {
    button.innerText = copyButtonLabel;
  }, 700);
}
```

Putting it together, the layout script looks like this:

```html
---
---

<script>
  let copyButtonLabel = "Copy Code";
  let codeBlocks = Array.from(document.querySelectorAll("pre"));

  for (let codeBlock of codeBlocks) {
    let wrapper = document.createElement("div");
    wrapper.style.position = "relative";

    let copyButton = document.createElement("button");
    copyButton.className = "copy-code";
    copyButton.innerHTML = copyButtonLabel;

    codeBlock.setAttribute("tabindex", "0");
    codeBlock.appendChild(copyButton);
    codeBlock.parentNode.insertBefore(wrapper, codeBlock);
    wrapper.appendChild(codeBlock);

    copyButton.addEventListener("click", async () => {
      await copyCode(codeBlock, copyButton);
    });
  }

  async function copyCode(block, button) {
    let code = block.querySelector("code");
    let text = code.innerText;

    await navigator.clipboard.writeText(text);
    button.innerText = "Code Copied";

    setTimeout(() => {
      button.innerText = copyButtonLabel;
    }, 700);
  }
</script>

<slot />
```

That is the whole interaction: find the snippets, add one button to each, and confirm the copy. The Clipboard API requires a secure context in modern browsers, so test the page over HTTPS (or on localhost) when you try it outside your local setup. You can adjust the label and styles to match the rest of your site.
