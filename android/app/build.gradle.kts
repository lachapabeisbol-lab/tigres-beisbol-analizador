plugins { id("com.android.application") }

android {
    namespace = "com.tigresbeisbol.mobile"
    compileSdk = 35

    defaultConfig {
        minSdk = 23
        targetSdk = 35
        versionCode = 4
        versionName = "1.0.3"
    }

    flavorDimensions += "app"
    productFlavors {
        create("analizador") {
            dimension = "app"
            applicationId = "com.tigresbeisbol.analizador"
            resValue("string", "app_name", "Tigres Analizador Prueba")
            buildConfigField("String", "START_URL", "\"https://lachapabeisbol-lab.github.io/tigres-beisbol-analizador/\"")
        }
        create("narrador") {
            dimension = "app"
            applicationId = "com.tigresbeisbol.narrador"
            resValue("string", "app_name", "Tigres Narrador PRUEBA")
            buildConfigField("String", "START_URL", "\"https://lachapabeisbol-lab.github.io/tigres-beisbol-analizador/narrador/\"")
        }
    }

    buildTypes {
        getByName("debug") {
            // Identificadores exclusivos: no sustituyen instalaciones anteriores.
            applicationIdSuffix = ".prueba213"
        }
    }

    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

// Iconos de escritorio específicos para cada variante de la aplicación.
