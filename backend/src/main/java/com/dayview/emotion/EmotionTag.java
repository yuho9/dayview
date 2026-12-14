package com.dayview.emotion;

import jakarta.persistence.*;

@Entity
@Table(name = "emotion_tags")
public class EmotionTag {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String name;

    protected EmotionTag() {}

    public Long getId() { return id; }
    public String getName() { return name; }
}
