const presets = [
  {
    "classes": [
      "Class A",
      "Class B"
    ],
    "counts": [
      20,
      10
    ],
    "targets": [
      "Value 1",
      "Value 2"
    ],
    "states": [
      "Rule 1",
      "Rule 2",
      "Fallback"
    ],
    "predictions": [
      [
        "Value 1",
        "Value 1"
      ],
      [
        "Value 1",
        null
      ]
    ],
    "production": [
      [
        [
          1.0,
          0.0
        ],
        [
          1.0,
          0.0
        ]
      ],
      [
        [
          1.0,
          0.0
        ],
        [
          0.0,
          1.0
        ]
      ],
      [
        [
          0.0,
          1.0
        ],
        [
          0.0,
          1.0
        ]
      ]
    ],
    "mix": [
      0.65,
      0.1,
      0.25
    ]
  },
  {
    "classes": [
      "Surface [t]",
      "Flap from /t/"
    ],
    "counts": [
      69,
      13
    ],
    "targets": [
      "Raised",
      "Unraised"
    ],
    "states": [
      "Canonical",
      "Transparent",
      "Non-raising"
    ],
    "predictions": [
      [
        "Raised",
        "Raised"
      ],
      [
        "Raised",
        null
      ]
    ],
    "production": [
      [
        [
          1.0,
          0.0
        ],
        [
          1.0,
          0.0
        ]
      ],
      [
        [
          1.0,
          0.0
        ],
        [
          0.0,
          1.0
        ]
      ],
      [
        [
          0.0,
          1.0
        ],
        [
          0.0,
          1.0
        ]
      ]
    ],
    "mix": [
      0.75,
      0,
      0.25
    ]
  },
  {
    "classes": [
      "bad",
      "hammer",
      "cat",
      "fast",
      "bang"
    ],
    "counts": [
      1,
      1,
      1,
      1,
      1
    ],
    "targets": [
      "Tense",
      "Lax"
    ],
    "states": [
      "Traditional",
      "Nasal",
      "Fallback"
    ],
    "predictions": [
      [
        "Lax",
        "Lax",
        "Lax",
        "Tense",
        "Lax"
      ],
      [
        "Lax",
        "Tense",
        "Lax",
        "Lax",
        "Tense"
      ]
    ],
    "production": [
      [
        [
          1.0,
          0.0
        ],
        [
          0.0,
          1.0
        ],
        [
          0.0,
          1.0
        ],
        [
          1.0,
          0.0
        ],
        [
          0.0,
          1.0
        ]
      ],
      [
        [
          0.0,
          1.0
        ],
        [
          1.0,
          0.0
        ],
        [
          0.0,
          1.0
        ],
        [
          0.0,
          1.0
        ],
        [
          1.0,
          0.0
        ]
      ],
      [
        [
          0.0,
          1.0
        ],
        [
          0.0,
          1.0
        ],
        [
          0.0,
          1.0
        ],
        [
          0.0,
          1.0
        ],
        [
          0.0,
          1.0
        ]
      ]
    ],
    "mix": [
      0.6,
      0.4,
      0
    ]
  }
];
