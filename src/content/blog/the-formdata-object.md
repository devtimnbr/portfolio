---
title: "Working with forms with vanilla JavaScript"
description: "Read form values, send them with fetch, and handle a submission in an Express route using the browser's FormData API."
metaTitle: 'Working with Forms in Vanilla JavaScript: The FormData API'
author: "Tim Neubauer"
date: "06 Jan 2023"
block: 770693
img: '/blog/the-formdata-object.webp'
imgAlt: 'Title graphic: "Forms with vanilla JavaScript."'
draft: false
---

## The FormData Object

A form already knows which values belong together: its named inputs. `FormData` lets JavaScript use that same structure without collecting each field by hand. That makes it useful when a page should submit in the background, update without a reload, or add a value before sending the request.

Here is a small form to work with. The `name` attributes are what FormData uses as keys, so they matter more than the labels or input IDs:

```html
<form id="form">
  <label>Name:</label>
  <input type="text" name="name" />
  <br />
  <label>Email:</label>
  <input type="email" name="email" />
  <br />
  <button type="submit">Submit</button>
</form>
```

Create a FormData instance when the user submits the form:

```javascript
const form = document.querySelector("form");

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(form);
});
```

The browser's normal submission would navigate to the form's action URL. Here, `preventDefault()` keeps the page in place, and `new FormData(form)` reads the controls that have a `name` and are part of the submitted form.

Use `get()` to read one value. It returns `null` when the key is missing, so check that possibility if the value is required:

```javascript
const name = formData.get("name");
```

You can change a value before sending it with `set()`:

```javascript
formData.set("email", "new@email.com");
```

To send the form, pass the FormData object as the request body. The browser will set the multipart content type and its boundary for you; don't set that header manually.

```javascript
fetch("/api/submit", {
  method: "POST",
  body: formData,
});
```

This example sends a `POST` request to `/api/submit`. The server needs middleware that understands multipart form data to read this particular request format.

### Node.js Backend

Here is the route shape on an Express server. Express does not parse multipart bodies on its own; add middleware such as Multer before reading `req.body`:

```javascript
const express = require("express");
const multer = require("multer");

const app = express();
const upload = multer();

app.post("/api/submit", upload.none(), (req, res) => {
  const { name, email } = req.body;

  console.log(`Name: ${name}`);
  console.log(`Email: ${email}`);

  res.send("Form submitted successfully!");
});

app.listen(3000, () => {
  console.log("Server listening on port 3000");
});
```

`upload.none()` handles a multipart form with text fields and no files. After the middleware runs, those values are available on `req.body`. If your form includes file inputs, use Multer's file-handling methods instead and validate the uploaded files before using them.

The useful part of FormData is how little ceremony it adds: give your controls names, create the object from the form, and pass it to `fetch`. The browser handles the request encoding, while your server chooses middleware that matches it.
