const presets = [
  {
    "featureName": "Feature A",
    "predictors": ["Predictor A", "Predictor B"],
    "classFeatures": [[true, true], [true, false]],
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
    "featureName": "Raising",
    "predictors": ["Following underlying /t/", "Following surface [t]"],
    "classFeatures": [[true, true], [true, false]],
    "classes": [
      "write-type",
      "writer-type"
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
      "No raising"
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
    "featureName": "Tensing",
    "predictors": ["Traditional tensing context", "Prenasal context"],
    "classFeatures": [[false, false], [false, true], [false, false], [true, false], [false, true]],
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
