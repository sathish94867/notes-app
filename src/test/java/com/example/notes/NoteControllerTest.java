package com.example.notes;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class NoteControllerTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void addAndSearchNote() throws Exception {
        mvc.perform(post("/api/notes")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Shopping\",\"content\":\"milk, eggs\"}"))
            .andExpect(status().isCreated());

        mvc.perform(get("/api/notes").param("q", "milk"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].title").value("Shopping"));
    }

    @Test
    void blankTitleRejected() throws Exception {
        mvc.perform(post("/api/notes")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"\",\"content\":\"x\"}"))
            .andExpect(status().isBadRequest());
    }
}
