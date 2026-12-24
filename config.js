/* Everything Nate is likely to change lives here. */
window.SITE = {
  phone: "815-546-3032",
  sms: "+18155463032",

  positions: ["Infield", "Outfield", "Pitcher", "First base", "Catcher"],

  services: [
    { id: "breakin",  name: "Break-in & forming", blurb: "Yumomi-style break-in and shaping, so a stiff new glove closes the way you want it to." },
    { id: "relace",   name: "Relacing",           blurb: "Fresh lace for loose, dried or broken lacing." },
    { id: "repair",   name: "Repair",             blurb: "Broken laces, a floppy web and other game-day damage." },
    { id: "restore",  name: "Restoration",        blurb: "Bring a worn or old favorite glove back to life." }
  ],

  /* Fill in as Nate sends pricing. Example:  breakin: { Infield: "$50", Catcher: "$65" }
     Anything left blank shows as "Quote". */
  prices: { breakin: {}, relace: {}, repair: {}, restore: {} },

  /* Add a `file` (e.g. "assets/videos/breakin.mp4") to play a video on the page.
     Without one, the card links to the Facebook post. */
  videos: [
    { title: "Yumomi break-in & forming", url: "https://www.facebook.com/share/p/1CgRySuWo8/", file: "" },
    { title: "Outfielder's glove",        url: "https://www.facebook.com/share/p/1GwtLKRbC3/", file: "" }
  ]
};
